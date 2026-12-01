#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""CodeVerse Python 执行追踪器。

由 TypeScript 引擎（engine/pytracer/runner.ts）以子进程方式启动：

    python.exe -X utf8 -u tracer.py job.json

职责：
1. 读取 job.json（入口文件、用户文件清单、stdin 文本、预算）；
2. 用 sys.settrace 捕获用户文件的 call / line / return / exception 事件；
3. 把每一「录制步」的调用栈、变量、增量对象（dirty/removed）与新增输出
   序列化为 NDJSON，逐行写到真实 stdout，每行带 `@@CV@@` 前缀；
4. 拦截用户程序的 stdout/stderr 与 stdin，避免污染协议通道；
5. 预算（步数/行数/深度/对象数/输出字节/时间）触发时立即收尾并退出，
   保证无限循环等程序也能在限定时间内返回；
6. 用户异常/语法错误转成带中文 hint 的结构化 error，进程退出码始终为 0。

协议（每行一条 JSON）：
    @@CV@@{"type":"hello","protocol":1,"python":"3.12.10","files":[...]}
    @@CV@@{"type":"step","i":0,"file":"main.py","line":3,"kind":"line",
            "frames":[...],"dirty":[...],"removed":[],"out":"..."}
    @@CV@@{"type":"done","steps":42,"truncated":false,"limitsHit":null,
            "outputBytes":123,"error":null,"out":"尾部输出"}

值编码（为了减小体积）：
    Prim -> [0, "int", "42"]
    Ref  -> [1, objId]

注意：本文件只依赖 Python 标准库，不写任何临时文件（用户源码由 TS 侧落盘）。
"""

import builtins
import enum
import io
import json
import os
import sys
import time
import traceback
import types

PROTOCOL_VERSION = 1
PROTOCOL_PREFIX = '@@CV@@'

DEFAULT_LIMITS = {
    'maxTraceSteps': 4000,
    'maxExecSteps': 200000,
    'maxDepth': 300,
    'maxObjects': 3000,
    'maxOutputBytes': 1000000,
    'timeMs': 6000,
}

# 对象/值的展示上限（与 shared/trace.ts 的渲染能力约定一致）
MAX_VALUE_DEPTH = 6      # 容器嵌套深度上限
MAX_ELEMS = 200          # 单个容器最多展示/追踪的元素个数
MAX_STR = 80             # 字符串展示截断长度
MAX_KEY_LEN = 40         # 字典键展示截断长度
MAX_VARS_PER_FRAME = 200 # 单个栈帧最多展示的变量数
MAX_TYPE_SAMPLES = 8     # 推断容器元素类型时采样的元素数

_RUNTIME_HINTS = {
    'ZeroDivisionError': '除数为 0：请在除法前判断分母，或对除数做保护。',
    'IndexError': '下标越界：请确认索引在 0 到 len(...) - 1 之间。',
    'KeyError': '字典中没有这个键：可以先用 in 判断，或用 dict.get(key, 默认值)。',
    'TypeError': '类型不匹配：请检查参与运算或函数调用的对象类型。',
    'NameError': '使用了未定义的变量或函数：请检查拼写与作用域。',
    'UnboundLocalError': '局部变量在赋值前被使用：请检查函数内是否先赋值再读取。',
    'AttributeError': '对象没有该属性：请检查属性名拼写或对象类型。',
    'ValueError': '值不合法：请检查传入参数的内容。',
    'RecursionError': '递归层数过深：请检查递归终止条件，或提高 limits.maxDepth。',
    'MemoryError': '内存不足：请减小数据规模。',
    'EOFError': '输入已耗尽：请确认 input() / sys.stdin 需要的输入行数。',
    'ImportError': '导入模块失败：请确认模块名拼写，且只使用标准库。',
    'ModuleNotFoundError': '找不到模块：Python 示例只能使用标准库，第三方库不可用。',
    'FileNotFoundError': '文件不存在：请确认路径是否正确。',
    'UnicodeDecodeError': '文本解码失败：请确认文件使用 UTF-8 编码。',
    'AssertionError': '断言失败：请检查 assert 的条件是否成立。',
    'StopIteration': '迭代器已经耗尽：请检查 next() 的调用次数。',
    'KeyboardInterrupt': '执行被中断。',
}

_RUNTIME_DEFAULT_HINT = '请根据错误信息检查该行代码，必要时打印中间变量定位问题。'

# 这些类型不进入变量面板（避免全局区被函数/模块/类淹没）
_SKIP_TYPES = (
    types.ModuleType,
    types.FunctionType,
    types.BuiltinFunctionType,
    types.MethodType,
    types.BuiltinMethodType,
    types.MethodDescriptorType,
    types.WrapperDescriptorType,
    types.GetSetDescriptorType,
    types.MemberDescriptorType,
    types.GeneratorType,
    types.CoroutineType,
    types.AsyncGeneratorType,
    types.FrameType,
    types.CodeType,
    types.TracebackType,
)


# ---------------------------------------------------------------------------
# 协议输出
# ---------------------------------------------------------------------------


class ProtocolWriter:
    """把协议消息写到真实 stdout；用户程序看不到这个通道。"""

    def __init__(self, stream):
        self.stream = stream

    def emit(self, payload):
        try:
            line = PROTOCOL_PREFIX + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n'
            self.stream.write(line)
            self.stream.flush()
        except BaseException:
            # 接收端已经退出（管道关闭）时静默结束，不污染用户程序的错误输出
            os._exit(0)


# ---------------------------------------------------------------------------
# 用户输出 / 输入拦截
# ---------------------------------------------------------------------------


class OutputCapture:
    """收集用户 stdout/stderr 文本，按步增量取出；stderr 合并并加前缀。"""

    def __init__(self, limit):
        self.limit = max(0, int(limit))
        self.parts = []  # [[is_err, text], ...]
        self.total = 0
        self.overflow = False
        self.err_at_line_start = True
        self.on_limit = None  # 由 Tracer 注入，输出超预算时直接收尾

    def write(self, text, is_err):
        if not text:
            return
        if self.total >= self.limit:
            self.overflow = True
            if self.on_limit is not None:
                self.on_limit()
            return
        encoded = text.encode('utf-8', 'replace')
        truncated = False
        if len(encoded) > self.limit - self.total:
            keep = self.limit - self.total
            text = encoded[:keep].decode('utf-8', 'ignore')
            truncated = True
        if text:
            self.parts.append([is_err, text])
            self.total += len(text.encode('utf-8'))
        if truncated:
            self.overflow = True
            if self.on_limit is not None:
                self.on_limit()

    def take(self):
        """取出自上次调用以来新增的输出文本（含 stderr 前缀）。"""
        if not self.parts:
            return ''
        chunks = []
        err_at_start = self.err_at_line_start
        for is_err, text in self.parts:
            if not is_err:
                chunks.append(text)
                continue
            buffer = []
            for char in text:
                if err_at_start:
                    buffer.append('[stderr] ')
                    err_at_start = False
                buffer.append(char)
                if char == '\n':
                    err_at_start = True
            chunks.append(''.join(buffer))
        self.parts.clear()
        self.err_at_line_start = err_at_start
        return ''.join(chunks)


class StreamAdapter(io.TextIOBase):
    """替换 sys.stdout / sys.stderr 的最小文本流实现。"""

    def __init__(self, capture, is_err):
        self._capture = capture
        self._is_err = is_err
        self._binary = _BinaryAdapter(capture, is_err)

    def write(self, text):
        if not isinstance(text, str):
            text = str(text)
        self._capture.write(text, self._is_err)
        return len(text)

    def flush(self):
        return None

    def reconfigure(self, **kwargs):
        # 用户代码常见的 sys.stdout.reconfigure(...) 调用：捕获模式无需真正重配置
        return None

    def writable(self):
        return True

    def readable(self):
        return False

    def seekable(self):
        return False

    def isatty(self):
        return False

    @property
    def encoding(self):
        return 'utf-8'

    @property
    def errors(self):
        return 'replace'

    @property
    def buffer(self):
        return self._binary

    def fileno(self):
        raise io.UnsupportedOperation('fileno')


class _BinaryAdapter:
    def __init__(self, capture, is_err):
        self._capture = capture
        self._is_err = is_err

    def write(self, data):
        payload = bytes(data).decode('utf-8', 'replace')
        self._capture.write(payload, self._is_err)
        return len(data)

    def flush(self):
        return None


class StdinBuffer(io.StringIO):
    """用输入框文本替换 sys.stdin（支持 input() 与 read/readline）。"""

    def isatty(self):
        return False

    def fileno(self):
        raise io.UnsupportedOperation('fileno')


# ---------------------------------------------------------------------------
# 值编码工具
# ---------------------------------------------------------------------------


def _prim(type_name, text):
    return [0, type_name, text]


def _safe_repr(value, limit=MAX_STR):
    try:
        text = repr(value)
    except BaseException:
        text = '<%s>' % type(value).__name__
    if len(text) > limit:
        text = text[:limit] + '…'
    return text


def _quote(text):
    if len(text) > MAX_STR:
        text = text[:MAX_STR] + '…'
    try:
        return repr(text)
    except BaseException:
        return "'<str>'"


def _is_skippable(value):
    if isinstance(value, _SKIP_TYPES):
        return True
    if isinstance(value, type):
        return True
    return False


def _slots_fields(value):
    """读取 __slots__ 对象的字段（没有 __dict__ 时使用）。"""
    names = []
    for klass in type(value).__mro__:
        raw = klass.__dict__.get('__slots__')
        if raw is None:
            continue
        if isinstance(raw, str):
            raw = (raw,)
        for name in raw:
            if name in ('__dict__', '__weakref__'):
                continue
            names.append(name)
    if not names:
        return None
    data = {}
    for name in names:
        try:
            data[name] = getattr(value, name)
        except BaseException:
            continue
    return data or None


def _fields_of(value):
    """自定义对象的字段表；不是「类对象实例」时返回 None。"""
    try:
        data = vars(value)
    except TypeError:
        data = None
    except BaseException:
        return None
    if isinstance(data, dict):
        return data
    return _slots_fields(value)


def _is_pyobj(value):
    """用户自定义类实例（含 __dict__ 或 __slots__），映射为 pyobj。"""
    if _is_skippable(value):
        return False
    if isinstance(value, (list, tuple, dict, set, frozenset, str, bytes, bytearray, complex)):
        return False
    if isinstance(value, (bool, int, float)):
        return False
    if isinstance(value, enum.Enum):
        return False
    obj_type = type(value)
    if obj_type.__module__ == 'builtins':
        return False
    return _fields_of(value) is not None


def _is_trackable(value):
    """会在 Obj 面板中出现、需要分配 ObjId 的值。"""
    return isinstance(value, (list, tuple, dict, set, frozenset)) or _is_pyobj(value)


def _base_label(value):
    if _is_pyobj(value):
        return type(value).__name__
    return type(value).__name__


def _join_labels(labels):
    if not labels:
        return 'object'
    if len(labels) == 1:
        return labels[0]
    if len(labels) <= 3:
        return '|'.join(labels)
    return 'object'


def _describe(value, depth=0, seen=None):
    """推断显示类型，例如 list[int]、dict[str, int]、list[list[int]]。"""
    if depth > MAX_VALUE_DEPTH:
        return _base_label(value)
    if value is None:
        return 'None'
    if isinstance(value, bool):
        return 'bool'
    if isinstance(value, enum.Enum):
        return type(value).__name__
    if isinstance(value, int):
        return 'int'
    if isinstance(value, float):
        return 'float'
    if isinstance(value, str):
        return 'str'
    if isinstance(value, (bytes, bytearray)):
        return 'bytes'
    if isinstance(value, complex):
        return 'complex'
    if not isinstance(value, (list, tuple, dict, set, frozenset)) and not _is_pyobj(value):
        return type(value).__name__
    if seen is None:
        seen = set()
    marker = id(value)
    if marker in seen:
        return _base_label(value)
    seen = seen | {marker}
    if _is_pyobj(value):
        return type(value).__name__
    base = _base_label(value)
    if isinstance(value, dict):
        key_labels = []
        value_labels = []
        for index, (key, item) in enumerate(value.items()):
            if index >= MAX_TYPE_SAMPLES:
                break
            key_label = _describe(key, depth + 1, seen)
            value_label = _describe(item, depth + 1, seen)
            if key_label not in key_labels:
                key_labels.append(key_label)
            if value_label not in value_labels:
                value_labels.append(value_label)
        return '%s[%s, %s]' % (base, _join_labels(key_labels), _join_labels(value_labels))
    labels = []
    for index, item in enumerate(value):
        if index >= MAX_TYPE_SAMPLES:
            break
        label = _describe(item, depth + 1, seen)
        if label not in labels:
            labels.append(label)
    return '%s[%s]' % (base, _join_labels(labels))


def scalar_wire(value):
    """标量 → 协议值。容器由 ObjectTable 负责。"""
    if value is None:
        return _prim('NoneType', 'None')
    if isinstance(value, bool):
        return _prim('bool', 'True' if value else 'False')
    if isinstance(value, enum.Enum):
        return _prim('enum', '%s.%s' % (type(value).__name__, value.name))
    if isinstance(value, int):
        return _prim('int', str(value))
    if isinstance(value, float):
        return _prim('float', repr(value))
    if isinstance(value, str):
        return _prim('str', _quote(value))
    if isinstance(value, (bytes, bytearray)):
        return _prim('bytes', _safe_repr(value))
    if isinstance(value, complex):
        return _prim('complex', repr(value))
    return _prim(type(value).__name__, _safe_repr(value))


def _key_label(key):
    if isinstance(key, str):
        text = key
    elif isinstance(key, enum.Enum):
        text = '%s.%s' % (type(key).__name__, key.name)
    else:
        text = _safe_repr(key, MAX_KEY_LEN)
    if len(text) > MAX_KEY_LEN:
        text = text[:MAX_KEY_LEN] + '…'
    return text


def _addr_of(obj_id):
    return '@0x%s' % format(obj_id, 'X').rjust(2, '0')


def _matrix_rows(value):
    """所有元素都是等长 list/tuple 时返回行切片，否则返回 None。"""
    if not isinstance(value, (list, tuple)) or len(value) == 0:
        return None
    rows = value[:MAX_ELEMS]
    first = rows[0]
    if not isinstance(first, (list, tuple)):
        return None
    width = len(first)
    for row in rows:
        if not isinstance(row, (list, tuple)) or len(row) != width:
            return None
    return rows


def _iter_limited(iterable):
    """只迭代前 MAX_ELEMS 项，避免复制大容器。"""
    for index, item in enumerate(iterable):
        if index >= MAX_ELEMS:
            return
        yield item


# ---------------------------------------------------------------------------
# 对象表：id 映射、增量（dirty/removed）与版本号
# ---------------------------------------------------------------------------


class FrameView:
    """一个用户栈帧的只读快照（错误步需要保存已出栈的帧）。"""

    __slots__ = ('fn', 'line', 'file_id', 'vars_dict', 'is_module', 'params')

    def __init__(self, fn, line, file_id, vars_dict, is_module, params):
        self.fn = fn
        self.line = line
        self.file_id = file_id
        self.vars_dict = vars_dict
        self.is_module = is_module
        self.params = params

    def copy(self, snapshot_vars=True):
        data = dict(self.vars_dict) if snapshot_vars else self.vars_dict
        return FrameView(self.fn, self.line, self.file_id, data, self.is_module, set(self.params))


class ObjectTable:
    """把 Python 对象（按运行时 id）映射为稳定的 ObjId，并计算每步增量。"""

    def __init__(self, max_objects, on_limit):
        self.max_objects = int(max_objects)
        self.on_limit = on_limit
        self.next_id = 1
        self.by_py = {}       # python id -> ObjId
        self.entries = {}     # ObjId -> {py, ver, sig, value, alive}
        self.alive_ids = set()

    # -- 收集 -------------------------------------------------------------
    def _collect(self, views):
        order = []
        seen = set()

        def visit(value, depth):
            if depth > MAX_VALUE_DEPTH or not _is_trackable(value):
                return
            marker = id(value)
            if marker in seen:
                return
            seen.add(marker)
            order.append(value)
            if len(order) > self.max_objects:
                self.on_limit('objects')
            if _is_pyobj(value):
                fields = _fields_of(value) or {}
                for item in _iter_limited(fields.values()):
                    visit(item, depth + 1)
                return
            rows = _matrix_rows(value)
            if rows is not None:
                for row in rows:
                    for item in _iter_limited(row):
                        visit(item, depth + 1)
                return
            if isinstance(value, dict):
                for item in _iter_limited(value.values()):
                    visit(item, depth + 1)
                return
            for item in _iter_limited(value):
                visit(item, depth + 1)

        for view in views:
            for name, value in view.vars_dict.items():
                if name.startswith('__'):
                    continue
                if _is_skippable(value):
                    continue
                visit(value, 0)
        return order

    # -- 渲染 -------------------------------------------------------------
    def value(self, value):
        """值 → 协议 Val；None 表示该值不展示。"""
        if _is_trackable(value):
            obj_id = self.by_py.get(id(value))
            if obj_id is not None:
                return [1, obj_id]
            if _is_pyobj(value):
                return _prim(type(value).__name__, '<%s 对象>' % type(value).__name__)
            return _prim(_base_label(value), '<%s 深度超限>' % _base_label(value))
        if _is_skippable(value):
            return None
        return scalar_wire(value)

    def _element(self, value):
        wire = self.value(value)
        if wire is None:
            return scalar_wire(value)
        return wire

    def _render(self, value, obj_id, version):
        wire = {
            'id': obj_id,
            'ver': version,
            'kind': 'array',
            'type': _describe(value),
            'alive': True,
            'addr': _addr_of(obj_id),
        }
        if _is_pyobj(value):
            fields = {}
            data = _fields_of(value) or {}
            for index, (key, item) in enumerate(data.items()):
                if index >= MAX_ELEMS:
                    break
                fields[_key_label(key)] = self._element(item)
            wire['kind'] = 'pyobj'
            wire['type'] = type(value).__name__
            wire['fields'] = fields
            wire['cap'] = len(fields)
            return wire
        rows = _matrix_rows(value)
        if rows is not None:
            rendered_rows = []
            for row in rows:
                rendered_rows.append([self._element(item) for item in _iter_limited(row)])
            wire['kind'] = 'matrix'
            wire['rows'] = rendered_rows
            wire['cap'] = len(rows)
            return wire
        if isinstance(value, dict):
            fields = {}
            for index, (key, item) in enumerate(value.items()):
                if index >= MAX_ELEMS:
                    break
                fields[_key_label(key)] = self._element(item)
            wire['kind'] = 'struct'
            wire['fields'] = fields
            wire['cap'] = len(fields)
            return wire
        elems = [self._element(item) for item in _iter_limited(value)]
        wire['elems'] = elems
        # cap 与展示的元素数量一致，避免渲染层画出没有值的槽位
        wire['cap'] = len(elems)
        return wire

    def _signature(self, wire):
        # 版本号不参与内容指纹；字段排序保证字典插入顺序变化不产生假增量
        content = {key: value for key, value in wire.items() if key != 'ver'}
        return json.dumps(content, ensure_ascii=False, sort_keys=True, separators=(',', ':'))

    # -- 快照 -------------------------------------------------------------
    def snapshot(self, views):
        order = self._collect(views)

        # 第一遍：确保每个可达对象都有稳定 ObjId
        for value in order:
            marker = id(value)
            obj_id = self.by_py.get(marker)
            if obj_id is None:
                obj_id = self.next_id
                self.next_id += 1
                self.by_py[marker] = obj_id
                self.entries[obj_id] = {
                    'py': marker,
                    'ver': 0,
                    'sig': None,
                    'value': value,
                    'alive': True,
                }
                self.alive_ids.add(obj_id)

        # 第二遍：渲染内容、对比指纹、计算 ver 与 dirty
        dirty = []
        current_ids = set()
        for value in order:
            obj_id = self.by_py[id(value)]
            current_ids.add(obj_id)
            entry = self.entries[obj_id]
            wire = self._render(value, obj_id, entry['ver'])
            signature = self._signature(wire)
            if entry['sig'] != signature:
                if entry['sig'] is not None:
                    entry['ver'] += 1
                entry['sig'] = signature
                wire['ver'] = entry['ver']
                dirty.append(wire)

        # 不再可达的对象：进入 removed，并释放强引用（允许 id() 复用）
        removed = sorted([obj_id for obj_id in self.alive_ids if obj_id not in current_ids])
        for obj_id in removed:
            entry = self.entries.pop(obj_id, None)
            if entry is not None:
                self.by_py.pop(entry['py'], None)
            self.alive_ids.discard(obj_id)

        dirty.sort(key=lambda item: item['id'])
        return dirty, removed


# ---------------------------------------------------------------------------
# 追踪器
# ---------------------------------------------------------------------------


class Tracer:
    """sys.settrace 回调：录制步、维护预算、生成 done 消息。"""

    def __init__(self, file_ids, entry_id, limits, writer, capture):
        self.file_ids = file_ids
        self.entry_id = entry_id
        self.limits = limits
        self.writer = writer
        self.capture = capture
        self.table = ObjectTable(limits['maxObjects'], self.halt)
        self.capture.on_limit = lambda: self.halt('output', '输出超过上限')
        self.steps = 0
        self.line_events = 0
        self.step_index = 0
        self.last_file = entry_id
        self.last_line = 1
        self.last_kind = None
        self.called = set()       # 已在 call 事件中出现、等待第一次 line 事件的帧 id
        self.raising = set()      # 正在异常传播的帧 id（其 return 事件代表「异常退出」）
        self.stopping = False
        self.truncated = None
        self.abort_message = ''
        self.pending_error = None
        self.module_globals = None
        self.deadline = None
        self.time_limit_ms = limits['timeMs']

    # -- 预算中止 ---------------------------------------------------------
    def start(self, module_globals):
        self.module_globals = module_globals
        self.deadline = time.monotonic() + max(0, self.time_limit_ms) / 1000.0

    def halt(self, reason, message=''):
        """预算/内部错误：尽力发出 done 后立即退出，避免被用户 except 吞掉。"""
        if self.stopping:
            os._exit(0)
        self.stopping = True
        self.truncated = reason
        self.abort_message = message
        try:
            sys.settrace(None)
        except BaseException:
            pass
        error = self._budget_error(reason, message)
        payload = {
            'type': 'done',
            'steps': self.steps,
            'truncated': True,
            'limitsHit': reason,
            'outputBytes': self.capture.total,
            'error': error,
        }
        trailing = self.capture.take()
        if trailing:
            payload['out'] = trailing
        try:
            self.writer.emit(payload)
        finally:
            os._exit(0)

    def _budget_error(self, reason, message):
        line = max(1, int(self.last_line or 1))
        file_id = self.last_file or self.entry_id
        limits = self.limits
        if reason == 'steps':
            text = '轨迹步数超过上限（%d 步）' % limits['maxTraceSteps']
            hint = '已停止录制：可缩小数据规模，或提高 limits.maxTraceSteps。'
        elif reason == 'exec':
            text = '执行行数超过上限（%d 行）' % limits['maxExecSteps']
            hint = '已停止追踪：请检查是否存在死循环或过大的循环次数。'
        elif reason == 'time':
            text = '执行时间超过上限（%d ms）' % limits['timeMs']
            hint = '已停止追踪：请检查是否存在死循环，或降低算法复杂度。'
        elif reason == 'depth':
            text = '调用栈深度超过上限（%d 层）' % limits['maxDepth']
            hint = '已停止追踪：请检查递归的终止条件是否正确。'
        elif reason == 'objects':
            text = '对象数量超过上限（%d 个）' % limits['maxObjects']
            hint = '已停止追踪：请减小数据结构规模，或提高 limits.maxObjects。'
        elif reason == 'output':
            text = '输出超过上限（%d 字节）' % limits['maxOutputBytes']
            hint = '已停止录制：请减少 print 的数量或输出内容。'
        elif reason == 'internal':
            text = '追踪器内部错误：%s' % (message or '未知错误')
            hint = '请反馈该问题；可以尝试缩小代码规模后重试。'
        elif reason == 'protocol':
            text = '追踪协议通道已关闭'
            hint = '请重新运行。'
        else:
            text = '执行已停止：%s' % (message or reason)
            hint = '请检查代码与限制设置。'
        if message and reason not in ('internal', 'steps', 'exec', 'time', 'depth', 'objects', 'output'):
            text = '%s（%s）' % (text, message)
        return {'kind': 'budget', 'file': file_id, 'line': line, 'message': text, 'hint': hint}

    # -- 帧与变量 ---------------------------------------------------------
    def _file_id(self, frame):
        return self.file_ids.get(frame.f_code.co_filename)

    def _frame_view(self, frame):
        code = frame.f_code
        is_module = code.co_name == '<module>'
        try:
            vars_dict = frame.f_globals if is_module else frame.f_locals
        except BaseException:
            vars_dict = {}
        if not isinstance(vars_dict, dict):
            try:
                vars_dict = dict(vars_dict)
            except BaseException:
                vars_dict = {}
        param_count = code.co_argcount + code.co_kwonlyargcount
        if code.co_flags & 0x04:  # CO_VARARGS
            param_count += 1
        if code.co_flags & 0x08:  # CO_VARKEYWORDS
            param_count += 1
        params = set(code.co_varnames[:param_count])
        try:
            line = frame.f_lineno
        except BaseException:
            line = 0
        return FrameView(code.co_name, line, self._file_id(frame), vars_dict, is_module, params)

    def _frame_views(self, frame):
        chain = []
        current = frame
        while current is not None:
            if self._file_id(current) is not None:
                chain.append(current)
                if len(chain) > self.limits['maxDepth']:
                    self.last_line = max(1, getattr(frame, 'f_lineno', 1))
                    self.last_file = self._file_id(frame) or self.entry_id
                    self.halt('depth', '用户栈帧数量超过 %d' % self.limits['maxDepth'])
            current = current.f_back
        chain.reverse()
        return [self._frame_view(item) for item in chain]

    def _wire_frame(self, view, depth):
        variables = []
        index = 0
        for name, value in view.vars_dict.items():
            if name.startswith('__'):
                continue
            if _is_skippable(value):
                continue
            wire = self.table.value(value)
            if wire is None:
                continue
            scope = 'param' if name in view.params else ('global' if view.is_module else 'local')
            variables.append({'name': name, 'val': wire, 'scope': scope})
            index += 1
            if index >= MAX_VARS_PER_FRAME:
                break
        return {
            'depth': depth,
            'fn': view.fn,
            'line': max(1, int(view.line or 1)),
            'file': view.file_id or self.entry_id,
            'vars': variables,
        }

    # -- 录制 -------------------------------------------------------------
    def record(self, kind, views, line, file_id):
        if self.steps >= self.limits['maxTraceSteps']:
            self.last_file = file_id
            self.last_line = max(1, int(line or 1))
            self.halt('steps', '轨迹步数达到上限')
        dirty, removed = self.table.snapshot(views)
        frames = [self._wire_frame(view, depth) for depth, view in enumerate(views)]
        output = self.capture.take()
        message = {
            'type': 'step',
            'i': self.step_index,
            'file': file_id,
            'line': max(1, int(line or 1)),
            'kind': kind,
            'frames': frames,
            'dirty': dirty,
            'removed': removed,
        }
        if output:
            message['out'] = output
        self.writer.emit(message)
        self.step_index += 1
        self.steps += 1
        self.last_kind = kind
        self.last_line = max(1, int(line or 1))
        self.last_file = file_id

    # -- 事件处理 ---------------------------------------------------------
    def on_line(self, frame):
        self.line_events += 1
        limits = self.limits
        if self.line_events > limits['maxExecSteps']:
            self.halt('exec', 'line 事件超过上限')
        if self.deadline is not None and time.monotonic() > self.deadline:
            self.halt('time', '执行超过时间上限')
        views = self._frame_views(frame)
        kind = 'line'
        frame_key = id(frame)
        if frame.f_code.co_name != '<module>' and frame_key in self.called:
            kind = 'call'
            self.called.discard(frame_key)
        file_id = self._file_id(frame) or self.entry_id
        self.record(kind, views, frame.f_lineno, file_id)

    def on_return(self, frame):
        views = self._frame_views(frame)
        file_id = self._file_id(frame) or self.entry_id
        self.record('return', views, frame.f_lineno, file_id)

    def on_end(self, frame):
        # 预算刚好用完时程序已正常结束，不再追加 end 步，避免把「完成」误报成截断
        if self.steps >= self.limits['maxTraceSteps']:
            return
        views = self._frame_views(frame)
        self.record('end', views, frame.f_lineno, self._file_id(frame) or self.entry_id)

    def on_exception(self, frame, arg):
        exc_type, exc_value = arg[0], arg[1]
        if isinstance(exc_value, (StopIteration, GeneratorExit, KeyboardInterrupt)):
            return
        if self.pending_error is not None and self.pending_error.get('exc') is exc_value:
            return  # 同一异常向外传播：保留最内层（抛出点）的快照
        try:
            views = [view.copy() for view in self._frame_views(frame)]
        except BaseException:
            return
        try:
            message = str(exc_value)
        except BaseException:
            message = ''
        text = '%s: %s' % (exc_type.__name__, message) if message else exc_type.__name__
        self.pending_error = {
            'exc': exc_value,
            'views': views,
            'line': frame.f_lineno,
            'file': self._file_id(frame) or self.entry_id,
            'message': text,
            'hint': _RUNTIME_HINTS.get(exc_type.__name__, _RUNTIME_DEFAULT_HINT),
            'name': exc_type.__name__,
        }

    def trace(self, frame, event, arg):
        if self.stopping:
            os._exit(0)
        if frame.f_code.co_filename not in self.file_ids:
            return None
        self.last_file = self._file_id(frame) or self.entry_id
        try:
            self.last_line = frame.f_lineno
        except BaseException:
            self.last_line = 1
        try:
            if event == 'call':
                self.called.add(id(frame))
            elif event == 'line':
                # 一旦该帧继续执行新的一行，说明之前捕获的异常已经被处理
                self.raising.discard(id(frame))
                self.on_line(frame)
            elif event == 'return':
                # exception 事件之后同一帧的 return 代表异常退出，不录制为 return/end；
                # 正常返回才录制（末尾的 end 步由模块返回或 finish_normal 补齐）。
                self.called.discard(id(frame))
                unwinding = id(frame) in self.raising
                self.raising.discard(id(frame))
                if not unwinding:
                    if frame.f_code.co_name == '<module>':
                        self.on_end(frame)
                    else:
                        self.on_return(frame)
            elif event == 'exception':
                self.raising.add(id(frame))
                self.on_exception(frame, arg)
        except RecursionError:
            self.halt('depth', '追踪器递归过深')
        except BaseException as exc:
            # 追踪器自身异常：写到真实 stderr 便于排查，同时按内部错误收尾
            try:
                traceback.print_exc(file=sys.__stderr__)
            except BaseException:
                pass
            self.halt('internal', '%s: %s' % (type(exc).__name__, exc))
        return self.trace

    # -- 收尾 -------------------------------------------------------------
    def finish_normal(self):
        if self.last_kind == 'end':
            return
        if self.steps >= self.limits['maxTraceSteps']:
            return
        views = []
        if self.module_globals is not None:
            views.append(
                FrameView(
                    '<module>',
                    max(1, self.last_line),
                    self.entry_id,
                    self.module_globals,
                    True,
                    set(),
                )
            )
        try:
            self.record('end', views, max(1, self.last_line), self.entry_id)
        except BaseException:
            pass

    def finish_system_exit(self):
        self.finish_normal()

    def finish_runtime_error(self, exc):
        name = type(exc).__name__
        try:
            message = str(exc)
        except BaseException:
            message = ''
        text = '%s: %s' % (name, message) if message else name
        pending = self.pending_error
        if pending is not None and pending.get('exc') is exc:
            views = pending['views']
            line = pending['line']
            file_id = pending['file']
            text = pending['message']
        else:
            views, line, file_id = self._views_from_traceback(exc)
        error = {
            'kind': 'runtime',
            'file': file_id,
            'line': max(1, int(line or 1)),
            'message': text,
            'hint': _RUNTIME_HINTS.get(name, _RUNTIME_DEFAULT_HINT),
        }
        try:
            if self.steps < self.limits['maxTraceSteps']:
                self.record('error', views, max(1, int(line or 1)), file_id)
        except BaseException:
            pass
        return error

    def _views_from_traceback(self, exc):
        frames = []
        tb = exc.__traceback__
        while tb is not None:
            frame = tb.tb_frame
            file_id = self.file_ids.get(frame.f_code.co_filename)
            if file_id is not None:
                is_module = frame.f_code.co_name == '<module>'
                try:
                    data = dict(frame.f_globals if is_module else frame.f_locals)
                except BaseException:
                    data = {}
                frames.append(
                    FrameView(
                        frame.f_code.co_name,
                        tb.tb_lineno,
                        file_id,
                        data,
                        is_module,
                        set(),
                    )
                )
            tb = tb.tb_next
        if not frames:
            line = 1
            file_id = self.entry_id
            frames = [
                FrameView('<module>', line, file_id, dict(self.module_globals or {}), True, set())
            ]
            return frames, line, file_id
        deepest = frames[-1]
        return frames, deepest.line, deepest.file_id


# ---------------------------------------------------------------------------
# 启动流程
# ---------------------------------------------------------------------------


def _syntax_hint(exc):
    message = (getattr(exc, 'msg', '') or '').lower()
    if 'indent' in message:
        return '请检查缩进：同一代码块必须保持一致的缩进层级（建议统一 4 个空格）。'
    if 'unexpected eof' in message or 'eof' in message:
        return '代码在括号或字符串未闭合时结束，请检查是否缺少右括号或引号。'
    if 'expected' in message and ':' in message:
        return '请检查 if/for/while/def/class 等语句末尾是否缺少冒号。'
    if 'unmatched' in message or 'closing parenthesis' in message:
        return '括号不匹配，请检查该行附近的圆括号、方括号或花括号是否成对。'
    if 'invalid syntax' in message:
        return '请检查该行是否存在拼写错误、缺少运算符或括号不匹配。'
    if 'cannot assign' in message or 'assignment' in message:
        return '赋值目标不合法：请检查等号左侧是否为可赋值的变量、下标或属性。'
    return '请检查该行附近的语法（冒号、括号、缩进与引号）。'


def _read_job(path):
    with open(path, 'r', encoding='utf-8') as handle:
        return json.load(handle)


def _load_limits(raw):
    limits = dict(DEFAULT_LIMITS)
    if isinstance(raw, dict):
        for key in DEFAULT_LIMITS:
            value = raw.get(key)
            if isinstance(value, (int, float)) and not isinstance(value, bool):
                if value >= 0:
                    limits[key] = int(value)
    return limits


def _resolve_files(job):
    """返回 (abs_path -> file_id, 文件列表, 入口 abs 路径, 入口 id)。"""
    raw_files = job.get('files')
    if not isinstance(raw_files, list):
        raw_files = []
    file_ids = {}
    prepared = []
    entry_id = str(job.get('entryId') or '')
    entry_abs = None
    for item in raw_files:
        if not isinstance(item, dict):
            continue
        file_id = str(item.get('id') or item.get('path') or 'main.py')
        path = str(item.get('file') or item.get('path') or 'main.py')
        abs_path = os.path.abspath(path)
        file_ids[abs_path] = file_id
        prepared.append({'id': file_id, 'path': abs_path})
        if entry_id and file_id == entry_id:
            entry_abs = abs_path
    if entry_abs is None and prepared:
        entry_abs = prepared[0]['path']
        entry_id = prepared[0]['id']
    return file_ids, prepared, entry_abs, entry_id


def main():
    # 协议通道：保存真实 stdout，后面用它输出 NDJSON
    real_stdout = sys.stdout
    real_stderr = sys.stderr
    try:
        real_stdout.reconfigure(encoding='utf-8', errors='replace', newline='\n')
    except BaseException:
        pass
    writer = ProtocolWriter(real_stdout)

    if len(sys.argv) < 2:
        writer.emit(
            {
                'type': 'done',
                'steps': 0,
                'truncated': True,
                'limitsHit': 'startup',
                'outputBytes': 0,
                'error': {
                    'kind': 'startup',
                    'file': 'main.py',
                    'line': 1,
                    'message': '缺少 job.json 参数',
                    'hint': '追踪器由 engine/pytracer/runner.ts 启动，请通过 runPython() 调用。',
                },
            }
        )
        return 0

    try:
        job = _read_job(sys.argv[1])
    except BaseException as exc:
        writer.emit(
            {
                'type': 'done',
                'steps': 0,
                'truncated': True,
                'limitsHit': 'startup',
                'outputBytes': 0,
                'error': {
                    'kind': 'startup',
                    'file': 'main.py',
                    'line': 1,
                    'message': '无法读取 job.json：%s' % exc,
                    'hint': '请检查临时目录权限，或重新运行。',
                },
            }
        )
        return 0

    limits = _load_limits(job.get('limits'))
    file_ids, prepared, entry_abs, entry_id = _resolve_files(job)
    writer.emit(
        {
            'type': 'hello',
            'protocol': PROTOCOL_VERSION,
            'python': '%d.%d.%d' % sys.version_info[:3],
            'files': prepared,
        }
    )

    if not entry_abs or not os.path.exists(entry_abs):
        writer.emit(
            {
                'type': 'done',
                'steps': 0,
                'truncated': True,
                'limitsHit': 'startup',
                'outputBytes': 0,
                'error': {
                    'kind': 'startup',
                    'file': entry_id or 'main.py',
                    'line': 1,
                    'message': '找不到入口文件 %s' % (entry_abs or ''),
                    'hint': '请检查 files/entry 配置，或重新运行。',
                },
            }
        )
        return 0

    # 用户源码目录加入 sys.path，使多文件示例里的 import 可用（入口目录优先）
    directories = []
    for item in prepared:
        directory = os.path.dirname(item['path'])
        if directory and directory not in directories:
            directories.append(directory)
    entry_directory = os.path.dirname(entry_abs)
    ordered_directories = [entry_directory] + [
        directory for directory in directories if directory != entry_directory
    ]
    for directory in reversed(ordered_directories):
        if directory not in sys.path:
            sys.path.insert(0, directory)
    sys.dont_write_bytecode = True

    try:
        with open(entry_abs, 'r', encoding='utf-8') as handle:
            source = handle.read()
    except BaseException as exc:
        writer.emit(
            {
                'type': 'done',
                'steps': 0,
                'truncated': False,
                'limitsHit': None,
                'outputBytes': 0,
                'error': {
                    'kind': 'startup',
                    'file': entry_id,
                    'line': 1,
                    'message': '无法读取源码：%s' % exc,
                    'hint': '请确认文件使用 UTF-8 编码。',
                },
            }
        )
        return 0

    # 去掉 UTF-8 BOM，避免编译时被当成非法字符
    if source.startswith('\ufeff'):
        source = source[1:]

    try:
        code = compile(source, entry_abs, 'exec')
    except (SyntaxError, IndentationError, TabError) as exc:
        line = getattr(exc, 'lineno', None) or 1
        detail = getattr(exc, 'msg', '') or str(exc)
        writer.emit(
            {
                'type': 'done',
                'steps': 0,
                'truncated': False,
                'limitsHit': None,
                'outputBytes': 0,
                'error': {
                    'kind': 'syntax',
                    'file': entry_id,
                    'line': max(1, int(line)),
                    'message': 'SyntaxError: %s' % detail,
                    'hint': _syntax_hint(exc),
                },
            }
        )
        return 0
    except BaseException as exc:
        # 例如源码包含 NUL 字符时 compile 会抛 ValueError
        writer.emit(
            {
                'type': 'done',
                'steps': 0,
                'truncated': False,
                'limitsHit': None,
                'outputBytes': 0,
                'error': {
                    'kind': 'syntax',
                    'file': entry_id,
                    'line': 1,
                    'message': 'SyntaxError: %s' % exc,
                    'hint': '源码无法编译：请检查是否包含非法字符（如 NUL），或改用 UTF-8 编码。',
                },
            }
        )
        return 0

    # 输入：输入框文本替换 sys.stdin，并自定义 input()
    stdin_text = job.get('stdin')
    if not isinstance(stdin_text, str):
        stdin_text = ''
    sys.stdin = StdinBuffer(stdin_text)

    def _input(prompt=''):
        if prompt:
            sys.stdout.write(str(prompt))
        line = sys.stdin.readline()
        if not line:
            raise EOFError('EOF when reading a line')
        if line.endswith('\n'):
            line = line[:-1]
        if line.endswith('\r'):
            line = line[:-1]
        return line

    builtins.input = _input

    # 输出：捕获用户 stdout/stderr，协议仍走真实 stdout
    capture = OutputCapture(limits['maxOutputBytes'])
    sys.stdout = StreamAdapter(capture, False)
    sys.stderr = StreamAdapter(capture, True)
    # 用户代码里 print(..., file=sys.__stdout__) 也走捕获，防止污染协议通道；
    # 追踪器自己的诊断日志仍使用预先保存的 real_stderr。
    sys.__stdout__ = sys.stdout

    tracer = Tracer(file_ids, entry_id, limits, writer, capture)
    main_module = types.ModuleType('__main__')
    main_module.__file__ = entry_abs
    main_module.__builtins__ = builtins
    module_globals = main_module.__dict__
    sys.modules['__main__'] = main_module
    sys.argv = [entry_abs]

    tracer.start(module_globals)
    error = None
    sys.settrace(tracer.trace)
    try:
        exec(code, module_globals)
    except SystemExit:
        tracer.finish_system_exit()
    except BaseException as exc:
        error = tracer.finish_runtime_error(exc)
    finally:
        sys.settrace(None)

    if error is None:
        tracer.finish_normal()

    trailing = capture.take()
    payload = {
        'type': 'done',
        'steps': tracer.steps,
        'truncated': tracer.truncated is not None,
        'limitsHit': tracer.truncated,
        'outputBytes': capture.total,
        'error': error,
    }
    if trailing:
        payload['out'] = trailing
    writer.emit(payload)
    # 用户可能留下非守护线程；强制退出避免进程挂住
    try:
        real_stderr.flush()
    except BaseException:
        pass
    os._exit(0)


if __name__ == '__main__':
    try:
        main()
    except SystemExit:
        os._exit(0)
    except BaseException:
        try:
            traceback.print_exc(file=sys.__stderr__)
        except BaseException:
            pass
        os._exit(0)
