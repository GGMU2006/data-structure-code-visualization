import gdb
import itertools
import json
import os
import re

_OUT = os.environ.get('CV_OUT', 'snapshots.jsonl')
_MAX_CHILDREN = int(os.environ.get('CV_MAX_CHILDREN', '64'))
_MAX_DEPTH = int(os.environ.get('CV_MAX_DEPTH', '4'))
_MAX_DISPLAY = int(os.environ.get('CV_MAX_DISPLAY', '600'))


def scalar(value):
    try:
        text = str(value)
    except Exception as error:
        text = '<unreadable: %s>' % error
    return {
        'kind': 'scalar',
        'type': str(value.type),
        'value': text[:_MAX_DISPLAY],
    }


def encode(value, depth=0):
    if depth >= _MAX_DEPTH:
        return {'kind': 'truncated', 'type': str(value.type), 'display': '<depth limit>'}
    try:
        display = str(value)[:_MAX_DISPLAY]
    except Exception as error:
        display = '<unreadable: %s>' % error
    try:
        visualizer = gdb.default_visualizer(value)
    except Exception:
        visualizer = None
    if visualizer is not None:
        length_match = re.search(r'length (-?\d+)', display)
        if length_match and int(length_match.group(1)) < 0:
            return {
                'kind': 'unavailable',
                'type': str(value.type),
                'display': '<unavailable: uninitialized or invalid container>',
            }
        try:
            children = list(itertools.islice(visualizer.children(), _MAX_CHILDREN + 1))
        except Exception:
            children = []
        encoded = []
        unreadable = 0
        for child in children[:_MAX_CHILDREN]:
            name = str(child[0])
            child_value = encode(child[1], depth + 1)
            if child_value.get('kind') == 'unavailable' or '<unreadable' in str(child_value.get('display', '')):
                unreadable += 1
            encoded.append({'name': name, 'value': child_value})
        if unreadable > 0:
            return {
                'kind': 'unavailable',
                'type': str(value.type),
                'display': f'<unavailable: {unreadable} unreadable children>',
            }
        return {
            'kind': 'pretty',
            'type': str(value.type),
            'display': display,
            'children': encoded,
            'truncatedChildren': len(children) > _MAX_CHILDREN,
        }
    code = value.type.code
    if code in (gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION):
        encoded = []
        for field in value.type.fields():
            if field.is_base_class or not field.name:
                continue
            try:
                field_value = value[field.name]
            except Exception:
                continue
            encoded.append({'name': field.name, 'value': encode(field_value, depth + 1)})
        return {
            'kind': 'struct',
            'type': str(value.type),
            'display': display,
            'children': encoded,
            'truncatedChildren': len(encoded) > _MAX_CHILDREN,
        }
    return scalar(value)


def snapshot():
    frame = gdb.selected_frame()
    sal = frame.find_sal()
    line = sal.line if sal is not None and sal.line else 0
    locals_out = []
    block = frame.block()
    seen = set()
    while block is not None:
        for symbol in block:
            if not symbol.is_variable and not symbol.is_argument:
                continue
            name = symbol.name
            if name in seen or name.startswith('__'):
                continue
            seen.add(name)
            try:
                value = frame.read_var(symbol)
            except Exception:
                continue
            locals_out.append({'name': name, 'value': encode(value)})
        block = block.superblock
    record = {
        'line': line,
        'function': frame.name() or '',
        'locals': locals_out[:_MAX_CHILDREN],
    }
    with open(_OUT, 'a', encoding='utf-8') as output:
        output.write(json.dumps(record, ensure_ascii=False) + '\n')
