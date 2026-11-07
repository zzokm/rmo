import json

with open('rmo figma', 'r', encoding='utf-8') as f:
    data = json.load(f)

for s in data['children']:
    if s['name'] == 'Sales Performance Dashboard':
        def print_nodes(node, prefix=""):
            name = node.get('name', '')
            w = node.get('width', 0)
            h = node.get('height', 0)
            chars = repr(node.get('characters', '')) if 'characters' in node else ''
            print(f"{prefix}{name} ({w}x{h}) {chars}")
            for c in node.get('children', []):
                print_nodes(c, prefix + "  ")
        
        for c in s.get('children', []):
            if 'Chart' in c.get('name', '') or 'Pipeline by Stage' in c.get('name', '') or 'Sales charts' in c.get('name', ''):
                print("FOUND:", c.get('name'))
                print_nodes(c)

