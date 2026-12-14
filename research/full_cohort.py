"""Extend the local pose cache to the full pinned catalogue without keeping RGB."""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote
import cohort


def process(item):
    folder,kind,file=item['path'].split('/')
    subject=int(folder[-1])
    number=int(file[:-4])
    name=f'{subject}-{kind}-{number:02}'
    cohort.extract((subject,kind,number))
    row=json.loads((cohort.ROOT/(name+'.json')).read_bytes())
    assert unquote(row['url']).endswith('/'+cohort.REV+'/'+item['path'])
    return row


def rows():
    catalog=json.loads(Path('outputs/catalogue.json').read_bytes())
    assert catalog['rev']==cohort.REV
    cohort.ROOT.mkdir(exist_ok=True,parents=True)
    cohort.net=cohort.model("multi",[0])
    with ThreadPoolExecutor(2) as pool:
        result=list(pool.map(process,catalog['items']))
    assert len(result)==160
    return result


if __name__=='__main__':
    data=rows()
    print(len(set(row['sha256'] for row in data)),sum(len(r['samples']) for r in data))
