# Books that are not on 5e.tools: sync5e/extra/bestiary/b_<BOOK>.json, added to the bestiary pack on every sync so the
# weekly rebuild keeps them. The Obsidian add-on reads them from index.files like any other book. They are left out of
# index.list (what the sheet's own Bestiary shows): the sheet has its own copy, shown only in the campaigns that use the book.
import hashlib, json, os, sys
NAMES = {'AE': ["Aetherial Expanse: A Swashbuckler's Guide", 'Ghostfire Gaming', '', 'homebrew']}

def add_bestiary(best_dir, extra_dir):
    ip = os.path.join(best_dir, 'index.json')
    I = json.load(open(ip, encoding='utf-8')); done = []
    if not os.path.isdir(extra_dir): return done
    for f in sorted(os.listdir(extra_dir)):
        if not (f.startswith('b_') and f.endswith('.json')): continue
        book = f[2:-5]; txt = open(os.path.join(extra_dir, f), encoding='utf-8').read(); L = json.loads(txt)
        if any(x['f'] != f for x in I['files'].get(book, [])): continue      # 5e.tools has the book itself now
        open(os.path.join(best_dir, f), 'w', encoding='utf-8').write(txt)
        I['total'] += len(L) - I['counts'].get(book, 0)
        I['files'][book] = [{'f': f, 'h': hashlib.sha1(txt.encode()).hexdigest()[:12], 'n': len(L)}]
        I['counts'][book] = len(L)
        if book in NAMES: I['names'][book] = NAMES[book]
        done.append((book, len(L)))
    json.dump(I, open(ip, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return done

if __name__ == '__main__':
    print(add_bestiary(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extra', 'bestiary')))
