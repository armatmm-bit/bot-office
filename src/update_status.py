#!/usr/bin/env python3
"""Build status.json from real agent activity on this box.

Sources (read-only, no message bodies):
  - /home/box/agent-data/agents/*/profile.json  (id, name)
  - /home/box/agent-data/search-index.db        (last message timestamp + role only)
  - /home/box/agent-data/agents/active-agent.json
  - /workspace/bot-office/src/bots.json         (public role label)

Never invents activity: if there is no timestamp, the agent is idle
and the task field is left empty. Conversation text is never copied
into the feed (no money, family, phones, or other private details).
"""
from __future__ import annotations

import json
import os
import sqlite3
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path('/workspace/bot-office')
AGENTS_DIR = Path('/home/box/agent-data/agents')
INDEX_DB = Path('/home/box/agent-data/search-index.db')
BOTS_JSON = ROOT / 'src' / 'bots.json'
OUT = ROOT / 'status.json'
TZ = timezone(timedelta(hours=5))  # Asia/Aqtau, UTC+5
# An agent is "working" only if a real message arrived within this window.
WORKING_MIN = 15


def now_local():
    return datetime.now(TZ)


def iso(ms):
    if not ms:
        return None
    return datetime.fromtimestamp(ms / 1000, TZ).isoformat(timespec='seconds')


def load_profiles():
    agents = []
    if not AGENTS_DIR.is_dir():
        return agents
    for d in sorted(AGENTS_DIR.iterdir()):
        if not d.is_dir():
            continue
        prof = d / 'profile.json'
        if not prof.is_file():
            continue
        try:
            data = json.loads(prof.read_text())
        except Exception:
            continue
        name = (data.get('name') or '').strip()
        if not name:
            continue
        agents.append({'id': d.name, 'name': name})
    return agents


def load_roles():
    roles = {}
    if BOTS_JSON.is_file():
        try:
            raw = json.loads(BOTS_JSON.read_text())
            for name, rec in raw.items():
                if isinstance(rec, list) and len(rec) > 1 and rec[1]:
                    roles[name] = str(rec[1]).strip()
        except Exception:
            pass
    return roles


def last_activity():
    """agent_id -> {ts_ms, last_role} from search-index, no bodies."""
    out = {}
    if not INDEX_DB.is_file():
        return out
    try:
        con = sqlite3.connect(f'file:{INDEX_DB}?mode=ro', uri=True, timeout=8)
        con.execute('PRAGMA query_only=ON')
        rows = con.execute(
            'SELECT agent_id, MAX(timestamp_ms) FROM messages GROUP BY agent_id'
        ).fetchall()
        for aid, ts in rows:
            if not aid or not ts:
                continue
            role = con.execute(
                'SELECT role FROM messages WHERE agent_id=? ORDER BY timestamp_ms DESC LIMIT 1',
                (aid,),
            ).fetchone()
            out[aid] = {'ts_ms': int(ts), 'last_role': (role[0] if role else None)}
        con.close()
    except Exception:
        return out
    return out


def active_agent_id():
    p = AGENTS_DIR / 'active-agent.json'
    if not p.is_file():
        return None
    try:
        return json.loads(p.read_text()).get('activeAgentId')
    except Exception:
        return None


# Office page still uses the original names from bots.json; some profiles
# were later renamed. Map by stable agent id so the page can match them.
# Do not guess names that we cannot tie to an id.
OFFICE_NAME_BY_ID = {
    '5658781e-056c-40eb-8854-374665f45759': 'Платформа Управления Power Up',
    '59e78a99-d8ca-4438-bbde-7878179d2920': 'Сбор Новостей По Кредитам В Рк',
    '6e109144-f1b0-47ac-b8da-0fc2c001d753': 'Ai Сообщесво По Средам',
    '6e31a278-3cbc-422a-8708-36a3f6dc2930': 'Джет наблюдение',
    '8dabe664-d4ed-4b5d-bb16-1ae86751fc38': 'ИИ видео мастерклас',
    'cacfce98-903d-45db-999f-1f4c613aff6e': 'Баланс Для Инвесторов Power Up',
    'f55513d2-756a-4ace-be9c-5f5b696f81aa': 'кредит даму',
}


def build():
    now_ms = int(time.time() * 1000)
    roles = load_roles()
    activity = last_activity()
    active = active_agent_id()
    cutoff = now_ms - WORKING_MIN * 60 * 1000
    profiles = load_profiles()
    by_office = {}
    for rec in profiles:
        office = OFFICE_NAME_BY_ID.get(rec['id'], rec['name'])
        by_office[office] = rec
    # Also list office bots that currently have no profile folder — idle, no fake activity.
    office_names = list(roles.keys()) if roles else [r['name'] for r in profiles]
    agents = []
    seen = set()
    for office_name in office_names:
        rec = by_office.get(office_name)
        aid = rec['id'] if rec else None
        profile_name = rec['name'] if rec else office_name
        act = activity.get(aid) if aid else None
        ts = act['ts_ms'] if act else None
        working = bool(ts and ts >= cutoff)
        if aid and aid == active and ts and ts >= cutoff:
            working = True
        state = 'working' if working else 'idle'
        task = ''
        if working:
            task = roles.get(office_name) or roles.get(profile_name) or 'в работе'
        names = [office_name]
        if profile_name not in names:
            names.append(profile_name)
        agents.append({
            'id': aid,
            'name': office_name,
            'profile_name': profile_name,
            'names': names,
            'state': state,
            'last_active': iso(ts),
            'last_active_ms': ts,
            'task': task,
        })
        seen.add(office_name)
    # Any extra live profiles not in bots.json still appear under their profile name.
    for rec in profiles:
        office = OFFICE_NAME_BY_ID.get(rec['id'], rec['name'])
        if office in seen or rec['name'] in seen:
            continue
        act = activity.get(rec['id'])
        ts = act['ts_ms'] if act else None
        working = bool(ts and ts >= cutoff)
        agents.append({
            'id': rec['id'],
            'name': rec['name'],
            'profile_name': rec['name'],
            'names': [rec['name']],
            'state': 'working' if working else 'idle',
            'last_active': iso(ts),
            'last_active_ms': ts,
            'task': (roles.get(rec['name']) or 'в работе') if working else '',
        })
    payload = {
        'updated_at': now_local().isoformat(timespec='seconds'),
        'updated_ms': now_ms,
        'timezone': 'Asia/Aqtau',
        'working_window_min': WORKING_MIN,
        'agents': agents,
    }
    tmp = OUT.with_suffix('.json.tmp')
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n')
    tmp.replace(OUT)
    working = sum(1 for a in agents if a['state'] == 'working')
    return payload, working, len(agents)


if __name__ == '__main__':
    data, w, n = build()
    print(f'status.json: {n} agents, {w} working, updated {data["updated_at"]}')
