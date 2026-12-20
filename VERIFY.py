"""Run local release tests without installing software or calling providers."""
from pathlib import Path
import argparse, importlib.util, os, shutil, subprocess, sys, tempfile, re, json

root=Path(__file__).resolve().parent
env=dict(os.environ, FROST_ALLOW_EXTERNAL_APIS='0', FROST_ENABLE_STRANDS='0',
         PYTHON=sys.executable, PYTHONUTF8='1', OTEL_SDK_DISABLED='true')
def run(*args):
    print('+',*map(str,args),flush=True)
    subprocess.run(args,cwd=root,env=env,check=True)

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--full',action='store_true',help='Require Node and the pinned Strands SDK')
    args=cli.parse_args()
    sdk=importlib.util.find_spec('strands') is not None
    node=shutil.which('node')
    if args.full and (not sdk or not node):
        raise SystemExit('Full verification requires Node and requirements-strands-optional.txt')
    run(sys.executable,'-m','unittest','discover','-s','tests','-q')
    if sdk:
        run(sys.executable,'RUN_JUDGE_DEMO.py')
    else:
        print('Strands integration skipped. The SDK is optional for browser use.')
    if node:
        for script in ('trip_contract','trip_flow','camera_contract','offline_contract','ui_contract'):
            run(node,root/'scripts'/(script+'.cjs'))
    else:
        print('Node tests skipped. Install Node for JavaScript verification.')
    with tempfile.TemporaryDirectory() as folder:
        dist=Path(folder)
        run(sys.executable,'scripts/build_site.py',dist)
        worker=(dist/'service-worker.js').read_text(encoding='utf-8')
        shell=json.loads(re.search(r'const SHELL=(\[.*?\]);',worker).group(1).replace("'",'"'))
        for url in shell:
            if not (dist/(url.lstrip('/') or 'index.html')).is_file():
                raise SystemExit('Missing shell asset '+url)
        print('Verified all',len(shell),'static shell files.')
    print('Completed local checks. No field test or external service call was made.')
if __name__=='__main__':
    main()
