import json

with open('rmo figma', 'r', encoding='utf-8') as f:
    data = json.load(f)

def find_nodes(node, cond):
    if cond(node):
        yield node
    for c in node.get('children', []):
        yield from find_nodes(c, cond)

for s in data['children']:
    for node in find_nodes(s, lambda n: 'Sidebar' in n.get('name', '')):
        print(f"=== {node.get('name')} in {s.get('name')} ===")
        for c in node.get('children', []):
            text = c.get('characters', '')
            sub_texts = [sub.get('characters', '') for sub in find_nodes(c, lambda n: 'characters' in n)]
            print(f"  - {c.get('name')} [{c.get('type')}] fill={c.get('fills')} texts={sub_texts}")
        break
    break

