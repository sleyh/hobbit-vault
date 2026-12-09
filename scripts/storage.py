"""Re-sorts the collection into the binder storage (9 Dec 2026) and applies deck swaps.

Works on the committed src/data/copies.json and decks.json, so it needs no export or Forge files.
Storage rules:
  - decks: the main decks as listed in decks.json (the spare piles were dissolved)
  - binder: one copy of every Hobbit card number (HOB and HOC), the best version first (foil over normal)
  - rares: every other copy of a rare, mythic, special version (HOB 189+, HOC) or foil
  - bulk: every other normal common and uncommon
  - blb: Bloomburrow and other non-Hobbit cards that are not in a deck
Run: python3 scripts/storage.py
"""
import collections, json, os

D = os.path.join(os.path.dirname(__file__), '..', 'src', 'data')
cards = {c['id']: c for c in json.load(open(f'{D}/cards.json', encoding='utf-8'))}
copies = json.load(open(f'{D}/copies.json', encoding='utf-8'))
decks = json.load(open(f'{D}/decks.json', encoding='utf-8'))

# Swaps done on 9 Dec 2026: one special of each number goes into the binder, a normal copy (or a regular basic) into the deck.
# (deck, card out, printing out, card in, printing in); a card in of None means a regular basic land.
SWAPS = [
    ('goblins', 'HOB-201', 'Foil', 'HOB-158', 'Normal'),     # The Great Goblin
    ('humans', 'HOB-218', 'Foil', 'HOB-32', 'Normal'),       # Bilbo, Luckwearer
    ('dwarves', 'HOB-237', 'Normal', 'HOB-178', 'Normal'),   # Sting, Bilbo's Sword
    ('dwarves', 'HOB-287', 'Foil', 'HOB-17', 'Normal'),      # Kíli the Resourceful
    ('dwarves', 'HOB-216', 'Normal', 'HOB-16', 'Normal'),    # Iron Hills Blacksmith
    ('dwarves', 'HOB-252', 'Surge Foil', 'HOB-16', 'Normal'),
    ('goblins', 'HOB-227', 'Normal', 'HOB-99', 'Normal'),    # Glóin the Mighty
    ('dwarves', 'HOB-263', 'Surge Foil', 'HOB-99', 'Normal'),
    ('humans', 'HOB-189', 'Foil', None, 'Plains'), ('humans', 'HOB-190', 'Foil', None, 'Island'), ('humans', 'HOB-195', 'Foil', None, 'Island'),
    ('wolves', 'HOB-191', 'Foil', None, 'Swamp'), ('wolves', 'HOB-193', 'Foil', None, 'Forest'),
    ('wolves', 'HOB-196', 'Foil', None, 'Swamp'), ('wolves', 'HOB-198', 'Foil', None, 'Forest'),
    ('dwarves', 'HOB-192', 'Foil', None, 'Mountain'), ('dwarves', 'HOB-197', 'Foil', None, 'Mountain'),
    ('dwarves', 'HOB-313', 'Foil', None, 'Plains'), ('dwarves', 'HOB-314', 'Foil', None, 'Plains'), ('dwarves', 'HOB-315', 'Foil', None, 'Plains'),
]
APPLIED = os.path.join(os.path.dirname(__file__), 'storage_applied.json')
applied = set(json.load(open(APPLIED))) if os.path.exists(APPLIED) else set()

byid = {d['id']: d for d in decks}
def add(lst, card, pr, n):
    e = next((e for e in lst if e['card'] == card and e['printing'] == pr), None)
    if e: e['qty'] += n
    else: lst.append(dict(card=card, printing=pr, qty=n))
    if e and e['qty'] <= 0: lst.remove(e)
    assert not e or e['qty'] >= 0, (card, pr)
for i, (did, out, pout, inn, pin) in enumerate(SWAPS):
    tag = f'2026-12-09/{i}'
    if tag in applied: continue
    d = byid[did]
    e = next((e for e in d['main'] if e['card'] == out and e['printing'] == pout), None)
    assert e, f'{did} has no {out} {pout}'
    add(d['main'], out, pout, -1)
    if inn: add(d['main'], inn, pin, 1)
    else: d['basics'][pin] = d['basics'].get(pin, 0) + 1
    applied.add(tag)

# deck contents per version
indeck = collections.defaultdict(collections.Counter)
for d in decks:
    d['spares'] = []
    for e in d['main']: indeck[(e['card'], e['printing'])][f"{d['id']}:main"] += e['qty']
    d['main'].sort(key=lambda e: (cards[e['card']]['set'] != 'HOB', cards[e['card']]['num'], e['printing']))

# free copies per version, then sort them into the storage
free = {}
for c in copies:
    k = (c['card'], c['printing'])
    n = c['qty'] - sum(indeck[k].values())
    assert n >= 0, (k, c['qty'], dict(indeck[k]))
    free[k] = n
loc = collections.defaultdict(collections.Counter)
bynum = collections.defaultdict(list)
for k, n in free.items():
    if n: bynum[k[0]].append(k)
rank = {'Normal': 0, 'Foil': 1, 'Surge Foil': 2}
for cid, ks in bynum.items():
    c = cards[cid]
    if c['set'] not in ('HOB', 'HOC'):
        for k in ks: loc[k]['blb'] += free[k]
        continue
    ks.sort(key=lambda k: -rank[k[1]])
    loc[ks[0]]['binder'] += 1
    special = c['set'] == 'HOC' or c['num'] > 188 or c['rarity'] in ('rare', 'mythic')
    for k in ks:
        rest = free[k] - loc[k]['binder']
        if not rest: continue
        loc[k]['rares' if special or k[1] != 'Normal' else 'bulk'] += rest

for c in copies:
    k = (c['card'], c['printing'])
    c['locations'] = {**dict(indeck[k]), **{L: n for L, n in loc[k].items() if n}}
    assert sum(c['locations'].values()) == c['qty'], c

json.dump(copies, open(f'{D}/copies.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(decks, open(f'{D}/decks.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(sorted(applied), open(APPLIED, 'w'), indent=1)
tot = collections.Counter()
for c in copies:
    for L, n in c['locations'].items(): tot[L] += n
print(dict(sorted(tot.items())))
for d in decks: print(d['id'], sum(e['qty'] for e in d['main']) + sum(d['basics'].values()))
inbinder = {k[0] for k in loc if loc[k]['binder']}
missing = [k for k in {c['card'] for c in copies} if cards[k]['set'] in ('HOB', 'HOC') and k not in inbinder]
print('numbers only in decks:', len(missing))
