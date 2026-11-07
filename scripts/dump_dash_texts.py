import json

with open('rmo figma', 'r', encoding='utf-8') as f:
    data = json.load(f)

for s in data['children']:
    if s['name'] == 'Sales Performance Dashboard':
        def collect_texts(node):
            res = []
            if 'characters' in node:
                res.append((node.get('name'), repr(node.get('characters')), node.get('fontSize'), node.get('fills')))
            for c in node.get('children', []):
                res.extend(collect_texts(c))
            return res
        
        texts = collect_texts(s)
        for t in texts:
            print(f"{t[0]}: {t[1]} (size={t[2]})")

