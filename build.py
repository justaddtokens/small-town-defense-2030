"""Bundle a single offline page. Requires three 0.174 and esbuild on PATH or TOOL_DIR."""
import argparse
import os, pathlib, base64,subprocess,json
args=argparse.ArgumentParser()
args.add_argument('--site',action='store_true',help="Build the Workers site with local scores only")
args.add_argument('--no-music',action='store_true',help="Omit the original soundtrack and keep sound effects")
opts=args.parse_args()
site=opts.site
P=pathlib.Path(__file__).resolve().parent
os.chdir(P)
env=dict(os.environ)
tools=pathlib.Path(env.get("TOOL_DIR",P))
env["NODE_PATH"]=str(tools/"node_modules")
exe=next((str(x) for x in [tools/'esbuild.exe',tools/'node_modules'/'@esbuild'/'win32-x64'/'esbuild.exe',tools/'node_modules'/'.bin'/'esbuild'] if x.is_file()),'esbuild')
code='\n'.join((P/'src'/f).read_text(encoding='utf8') for f in ('world.js','district.js','ordnance.js','effects.js','street.js','collapse.js','flight.js','solids.js','cityvoxels.js','destruction.js','fire.js','audio.js','mission.js','operations.js','defense.js','replay.js','recap.js','town.js','records.js','presentation.js','display.js'))
# Static hosting has no shared scoreboard endpoint.
subprocess.run([exe,'--define:SHARED_SCORES='+('false' if site else 'true'),'--sourcefile=district.js','--bundle','--minify','--target=es2020','--legal-comments=inline','--outfile=vendor/game.js'],check=True,env=env,input=code.encode('utf8'))
src=(P/'src/shell.html').read_text(encoding='utf8')
src=src.replace('@STYLE@',(P/'src/title.css').read_text(encoding='utf8')).replace('@ART@',base64.b64encode((P/'assets/keyart.webp').read_bytes()).decode())
notices="Small Town Defense 2030 code and voxel data\n"+(P/'LICENSE').read_text(encoding='utf8')
notices+="\nArtwork, branding and original music excluded. Sound effects are CC0.\n"
notices+="https://github.com/justaddtokens/small-town-defense-2030/blob/main/ASSETS.md\n\n"
notices+=(P/'vendor/THREE-LICENSE.txt').read_text(encoding='utf8')
src=src.replace('@LICENSE@',notices).replace('@PANORAMA@',base64.b64encode((P/'assets/sky.png').read_bytes()).decode())
src=src.replace('@CITY@',base64.b64encode((P/'assets/city-faces.gz').read_bytes()).decode())
src=src.replace('@LAYOUT@',(P/'assets/layout.json').read_text()).replace('@SOLIDS@',base64.b64encode((P/'assets/solids.gz').read_bytes()).decode())
audio={f.stem:base64.b64encode(f.read_bytes()).decode() for f in sorted((P/'assets'/'sounds').glob('*.wav'))}
if len(audio)!=12: raise ValueError('Incomplete audio pack')
if not opts.no_music:
    audio["score"]=base64.b64encode((P/"assets/sounds/score.mp3").read_bytes()).decode()
src=src.replace('@AUDIO@',json.dumps(audio,separators=(',',':')))
src=src.replace('@GAME@',(P/'vendor/game.js').read_text(encoding='utf8').replace('</script','<\\/script'))
if site:
    out=P/'dist'
    if out.is_symlink() or out.resolve().parent!=P:
        raise RuntimeError("Expected a local dist directory")
    out.mkdir(exist_ok=True)
    if any(p.name!='index.html' or p.is_symlink() or not p.is_file() for p in out.iterdir()):
        raise RuntimeError("Unexpected files in dist. Only the public game belongs here.")
    if len(src.encode("utf8"))>25*1024*1024:
        raise ValueError("Page exceeds Workers static asset limit")
    page=out/'index.html'
else:
    page=P/'Small-Town-Defense-2030.html'
page.write_text(src, encoding='utf8',newline='\n')
print("Built",page.relative_to(P),page.stat().st_size,"bytes")
