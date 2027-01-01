"""Re-sorts the collection into the binder storage (9 Dec 2026) and applies deck swaps.

Works on the committed src/data/copies.json and decks.json, so it needs no export or Forge files.
Storage rules:
  - decks: the main decks as listed in decks.json (the spare piles were dissolved)
  - binder: one copy of every Hobbit card number (HOB and HOC), the best version first (foil over normal)
  - binder also holds every other copy of a rare, mythic, special version (HOB 189+, HOC) or foil (since 13 Dec 2026)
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
# Swaps done on 9 Dec 2026 with the first bought LTR cards
SWAPS += [
    ('dwarves', 'HOB-7', 'Foil', 'HOC-14', 'Foil'),          # Celebrate the Mountain-king -> Flowering of the White Tree
    ('dwarves', 'HOB-178', 'Normal', 'HOC-39', 'Normal'),    # Sting -> Andúril
    ('dwarves', 'HOB-185', 'Foil', 'LTC-300', 'Normal'),     # 2 Iron Hills -> 2 Clifftop Retreat
    ('dwarves', 'HOB-185', 'Foil', 'LTC-300', 'Normal'),
    ('dwarves', 'HOB-27', 'Foil', 'LTC-178', 'Normal'),      # Stone by Sunlight -> Swords to Plowshares
    ('humans', 'HOB-292', 'Foil', 'LTC-178', 'Normal'),      # Riddles in the Dark -> Swords to Plowshares
    ('humans', 'HOB-57', 'Normal', 'LTC-174', 'Normal'),     # Uncover the Moon-Letters -> Palace Jailer
    ('humans', 'HOB-59', 'Normal', 'LTC-172', 'Normal'),     # Wizard's Staff -> Marshal's Anthem
]
# Swaps done on 11-12 Dec 2026 with the Cardmarket order and the gift bundle
SWAPS += [
    ('dwarves', 'HOB-289', 'Foil', 'HOC-14', 'Normal'),     # An Unexpected Party -> 2nd Flowering of the White Tree
    ('dwarves', 'HOB-185', 'Normal', 'LTC-300', 'Normal'),  # 2 Iron Hills -> 2 Clifftop Retreat
    ('dwarves', 'HOB-185', 'Normal', 'LTC-300', 'Normal'),
    ('dwarves', 'HOB-20', 'Normal', 'LTR-38', 'Foil'),      # Magnificent End -> You Cannot Pass!
    ('dwarves', 'HOB-16', 'Normal', 'HOB-216', 'Normal'),   # Blacksmith: the binder's #216 into the deck, #16 into the binder
    ('wolves', 'HOB-69', 'Normal', 'LTC-201', 'Normal'),    # Gnashing of Teeth -> Go for the Throat
    ('wolves', 'HOB-188', 'Normal', 'LTC-346', 'Normal'),   # 2 Mirkwood -> 2 Woodland Cemetery
    ('wolves', 'HOB-188', 'Normal', 'LTC-346', 'Normal'),
    ('goblins', 'HOB-69', 'Normal', 'LTC-201', 'Normal'),   # Gnashing of Teeth -> Go for the Throat
    ('goblins', 'HOB-115', 'Normal', 'HOC-202', 'Normal'),  # Tidings of War -> Smite the Deathless
    ('humans', 'HOB-58', 'Normal', 'LTC-175', 'Normal'),    # Uneasy Partings -> Path to Exile
    ('humans', 'HOB-59', 'Normal', 'LTC-173', 'Normal'),    # Wizard's Staff -> Mentor of the Meek
    ('humans', None, 'Island', 'HOB-195', 'Foil'),          # a regular Island -> Island #195 foil
    ('elves', 'HOB-139', 'Normal', 'LTC-238', 'Normal'),    # 2 Warg Tactics -> 2 Elvish Mystic
    ('elves', 'HOB-139', 'Normal', 'LTC-238', 'Normal'),
]
# Swaps done on 13 Dec 2026: deck-only cards into the binder, replaced by box cards (tested with no loss)
SWAPS += [
    ('goblins', 'HOB-99', 'Normal', 'HOB-158', 'Normal'),   # Glóin -> 2nd The Great Goblin
    ('goblins', 'HOB-222', 'Foil', 'HOB-148', 'Normal'),    # Azog #222 -> 3rd Bolg of the North
    ('goblins', 'HOC-202', 'Normal', 'HOB-69', 'Normal'),   # Smite the Deathless -> Gnashing of Teeth
    ('elves', 'HOB-136', 'Normal', 'HOB-129', 'Normal'),    # Radagast -> 2nd Mirkwood Pathmaker
    ('elves', 'HOB-233', 'Normal', 'HOB-166', 'Normal'),    # Thranduil #233 -> normal #166
    ('humans', 'HOB-240', 'Foil', 'HOB-52', 'Normal'),      # The Lord of the Eagles #240 -> 3rd Ravenhill Flock
    ('dwarves', 'HOB-207', 'Foil', 'HOB-185', 'Normal'),    # The Lonely Mountain #207 -> Iron Hills
    ('goblins', 'HOB-72', 'Foil', 'LTR-125', 'Foil'),       # Gollum the Abandoned -> Fear, Fire, Foes!
    ('dwarves', 'HOB-107', 'Foil', 'LTR-145', 'Normal'),    # 1 Pinecone Strike -> Rising of the Day
    ('goblins', 'HOB-158', 'Normal', 'LTR-88', 'Normal'),   # 2nd The Great Goblin -> Gríma Wormtongue
    ('goblins', 'HOB-148', 'Normal', 'LTR-116', 'Normal'),  # 3rd Bolg of the North -> Book of Mazarbul
    ('humans', 'HOB-24', 'Normal', 'HOB-11', 'Normal'),     # 14 Dec: The Queen of Dale -> Eagle of the Great Shelf (binder gets #24)
    ('elves', 'HOB-163', 'Normal', 'HOB-143', 'Normal'),    # 14 Dec: Silvan Reveler -> Woodland Weavemaster (binder gets #163)
]
# Gift bundle foils that the binder gets later (11 Dec): until then the binder keeps the normal copy
FOIL_LATER = {f'HOB-{n}' for n in (8, 10, 21, 22, 28, 34, 63, 64, 71, 105, 124, 135, 153, 160, 183)}
# Card data for cards that came after 9 Dec
CATALOG = [
    dict(id='HOC-2', set='HOC', num=2, name='Gandalf, Party Guest', rarity='rare', cost='1 U R W', types='Legendary Creature Avatar Wizard', pt='3/4', cmc=4, colors=['U', 'R', 'W'],
         text='At the beginning of combat on your turn, you may cast an instant or sorcery spell with mana value X or less from your hand without paying its mana cost, where X is twice the number of legendary Wizards you control.'),
    dict(id='HOC-202', set='HOC', num=202, name='Smite the Deathless', rarity='common', cost='1 R', types='Instant', pt='', cmc=2, colors=['R'],
         text='Smite the Deathless deals 3 damage to target creature. If that creature would die this turn, exile it instead.'),
    dict(id='LTR-38', set='LTR', num=38, name='You Cannot Pass!', rarity='uncommon', cost='W', types='Instant', pt='', cmc=1, colors=['W'],
         text='Destroy target creature that blocked or was blocked by a legendary creature this turn.'),
    dict(id='LTR-125', set='LTR', num=125, name='Fear, Fire, Foes!', rarity='uncommon', cost='X R', types='Sorcery', pt='', cmc=1, colors=['R'],
         text="Damage can't be prevented this turn. Fear, Fire, Foes! deals X damage to target creature and 1 damage to each other creature with the same controller."),
    dict(id='LTR-145', set='LTR', num=145, name='Rising of the Day', rarity='uncommon', cost='2 R', types='Enchantment', pt='', cmc=3, colors=['R'],
         text='Creatures you control have haste.\nLegendary creatures you control get +1/+0.'),
    dict(id='LTR-88', set='LTR', num=88, name='Gríma Wormtongue', rarity='uncommon', cost='2 B', types='Legendary Creature Human Advisor', pt='1/4', cmc=3, colors=['B'],
         text="Your opponents can't gain life.\n{T}, Sacrifice another creature: Target player loses 1 life. If the sacrificed creature was legendary, amass Orcs 2."),
    dict(id='LTR-116', set='LTR', num=116, name='Book of Mazarbul', rarity='uncommon', cost='2 R', types='Enchantment Saga', pt='', cmc=3, colors=['R'],
         text='I — Amass Orcs 1.\nII — Amass Orcs 2.\nIII — Creatures you control get +1/+0 and gain menace until end of turn.'),
    dict(id='LTC-173', set='LTC', num=173, name='Mentor of the Meek', rarity='rare', cost='2 W', types='Creature Human Soldier', pt='2/2', cmc=3, colors=['W'],
         text='Whenever another creature with power 2 or less you control enters, you may pay {1}. If you do, draw a card.'),
    dict(id='LTC-175', set='LTC', num=175, name='Path to Exile', rarity='uncommon', cost='W', types='Instant', pt='', cmc=1, colors=['W'],
         text='Exile target creature. Its controller may search their library for a basic land card, put that card onto the battlefield tapped, then shuffle.'),
    dict(id='LTC-201', set='LTC', num=201, name='Go for the Throat', rarity='uncommon', cost='1 B', types='Instant', pt='', cmc=2, colors=['B'],
         text='Destroy target nonartifact creature.'),
    dict(id='LTC-238', set='LTC', num=238, name='Elvish Mystic', rarity='common', cost='G', types='Creature Elf Druid', pt='1/1', cmc=1, colors=['G'],
         text='{T}: Add {G}.'),
    dict(id='LTC-346', set='LTC', num=346, name='Woodland Cemetery', rarity='rare', cost='', types='Land', pt='', cmc=0, colors=['B', 'G'],
         text='Woodland Cemetery enters tapped unless you control a Swamp or a Forest.\n{T}: Add {B} or {G}.'),
]
# Cards bought after the 1 Dec export (Sorted export of 9 Dec 2026): (tag, card fields, printing, qty)
W = ['W']
NEW_CARDS = [
    ('2026-12-09/new/HOC-14', dict(id='HOC-14', set='HOC', num=14, name='Flowering of the White Tree', rarity='mythic', cost='W W', types='Legendary Enchantment', pt='', cmc=2, colors=W,
        text='Legendary creatures you control get +2/+1 and have ward {1}.\nNonlegendary creatures you control get +1/+1.'), 'Foil', 1),
    ('2026-12-09/new/HOC-39', dict(id='HOC-39', set='HOC', num=39, name='Andúril, Flame of the West', rarity='mythic', cost='3', types='Legendary Artifact Equipment', pt='', cmc=3, colors=[],
        text='Equipped creature gets +3/+1.\nWhenever equipped creature attacks, create two tapped 1/1 white Spirit creature tokens with flying. If that creature is legendary, instead create two of those tokens that are tapped and attacking.\nEquip {2}'), 'Normal', 1),
    ('2026-12-09/new/LTC-172', dict(id='LTC-172', set='LTC', num=172, name="Marshal's Anthem", rarity='rare', cost='2 W W', types='Enchantment', pt='', cmc=4, colors=W,
        text="Multikicker {1}{W} (You may pay an additional {1}{W} any number of times as you cast this spell.)\nCreatures you control get +1/+1.\nWhen Marshal's Anthem enters, return up to X target creature cards from your graveyard to the battlefield, where X is the number of times Marshal's Anthem was kicked."), 'Normal', 1),
    ('2026-12-09/new/LTC-174', dict(id='LTC-174', set='LTC', num=174, name='Palace Jailer', rarity='uncommon', cost='2 W W', types='Creature Human Soldier', pt='2/2', cmc=4, colors=W,
        text='When Palace Jailer enters, you become the monarch.\nWhen Palace Jailer enters, exile target creature an opponent controls until an opponent becomes the monarch.'), 'Normal', 1),
    ('2026-12-09/new/LTC-178', dict(id='LTC-178', set='LTC', num=178, name='Swords to Plowshares', rarity='uncommon', cost='W', types='Instant', pt='', cmc=1, colors=W,
        text='Exile target creature. Its controller gains life equal to its power.'), 'Normal', 2),
    ('2026-12-09/new/LTC-300', dict(id='LTC-300', set='LTC', num=300, name='Clifftop Retreat', rarity='rare', cost='', types='Land', pt='', cmc=0, colors=['R', 'W'],
        text='Clifftop Retreat enters tapped unless you control a Mountain or a Plains.\n{T}: Add {R} or {W}.'), 'Normal', 2),
]
APPLIED = os.path.join(os.path.dirname(__file__), 'storage_applied.json')
applied = set(json.load(open(APPLIED))) if os.path.exists(APPLIED) else set()

catalog_changed = False
for tag, card, pr, n in NEW_CARDS:
    card = dict(card, treatment='normal', artist='')
    if card['id'] not in cards: cards[card['id']] = card; catalog_changed = True
    if tag in applied: continue
    e = next((c for c in copies if c['card'] == card['id'] and c['printing'] == pr), None)
    if e: e['qty'] += n
    else: copies.append(dict(card=card['id'], printing=pr, qty=n, locations={}))
    applied.add(tag)
if catalog_changed:
    json.dump(sorted(cards.values(), key=lambda c: (c['set'] != 'HOB', c['set'], c['num'])), open(f'{D}/cards.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# Every other Magic card in the collection (Sorted export of 16 Dec 2026), built from Forge's card data
CATALOG += json.load(open(os.path.join(os.path.dirname(__file__), 'extra_cards.json'), encoding='utf-8'))
for card in CATALOG:
    if card['id'] not in cards: cards[card['id']] = dict(card, treatment='normal', artist=''); catalog_changed = True
if catalog_changed:
    json.dump(sorted(cards.values(), key=lambda c: (c['set'] != 'HOB', c['set'], c['num'])), open(f'{D}/cards.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# Optional: a Sorted export sets the count of every card the app knows (python3 scripts/storage.py export.csv)
import csv, re, sys
if len(sys.argv) > 1:
    f = open(sys.argv[1], encoding='utf-8-sig'); f.readline()
    tot = collections.Counter()
    for r in csv.DictReader(f):
        num = (re.match(r'\d+', r['Card Number']) or [''])[0]
        cid = f"{r['Set Code']}-{int(num)}" if num and r.get('Collection', 'mtg') == 'mtg' else None
        if cid in cards: tot[(cid, r['Printing'])] += int(r['Quantity'])
    have = {(c['card'], c['printing']): c for c in copies}
    for k, n in tot.items():
        if k in have: have[k]['qty'] = n
        else: copies.append(dict(card=k[0], printing=k[1], qty=n, locations={}))
    for k, c in have.items():
        if k not in tot: c['qty'] = 0
    copies[:] = [c for c in copies if c['qty']]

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
    if out is None:
        assert d['basics'].get(pout, 0) > 0, f'{did} has no regular {pout}'
        d['basics'][pout] -= 1
    else:
        e = next((e for e in d['main'] if e['card'] == out and e['printing'] == pout), None)
        assert e, f'{did} has no {out} {pout}'
        add(d['main'], out, pout, -1)
    if inn: add(d['main'], inn, pin, 1)
    else: d['basics'][pin] = d['basics'].get(pin, 0) + 1
    applied.add(tag)

# deck contents per version
indeck = collections.defaultdict(collections.Counter)
for d in decks:
    d.setdefault('spares', [])
    for part in ('main', 'spares'):
        if d['built']:   # cards of a planned deck stay where they are
            for e in d[part]: indeck[(e['card'], e['printing'])][f"{d['id']}:{part}"] += e['qty']
        d[part].sort(key=lambda e: (cards[e['card']]['set'] != 'HOB', cards[e['card']]['num'], e['printing']))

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
    if c['set'] not in ('HOB', 'HOC'):   # Bloomburrow and every other set
        for k in ks: loc[k]['blb'] += free[k]
        continue
    ks.sort(key=lambda k: -rank[k[1]] if cid not in FOIL_LATER else rank[k[1]])
    loc[ks[0]]['binder'] += 1
    special = c['set'] == 'HOC' or c['num'] > 188 or c['rarity'] in ('rare', 'mythic')
    for k in ks:
        rest = free[k] - loc[k]['binder']
        if not rest: continue
        loc[k]['binder' if special or k[1] != 'Normal' else 'bulk'] += rest   # 13 Dec: the rares box went into the binder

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
