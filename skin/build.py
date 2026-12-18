import argparse
import base64
import gzip
import html
import json
import os
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
DESIGN=ROOT/'design'
DIST=ROOT/'dist'
parser = argparse.ArgumentParser(description='Build the Atelier skin.')
parser.add_argument('--studio', action='store_true', help='Include the full private Studio collection.')
studio = parser.parse_args().studio
edition = 'atelier-studio' if studio else 'atelier'
machine_assets = DESIGN/'assets'
public_machine_assets = ROOT/'publishing/public-assets'
if not studio and public_machine_assets.is_dir():
    machine_assets = public_machine_assets
public_cups = ('decent-little-tipsy', 'decent-tipsy', 'decent-stacky')
catalogue = json.loads((DESIGN/'cups.json').read_text())
if not studio:
    cups_by_id = {cup['id']: cup for cup in catalogue}
    catalogue = [cups_by_id[cup_id] for cup_id in public_cups]
model_specs = json.loads((DESIGN/'curated-cups.json').read_text())
model_ids = (cup['id'] for cup in catalogue if cup['id'] in model_specs) if studio else public_cups
models = {cup_id: model_specs[cup_id] for cup_id in model_ids}
default_cup = next((cup['id'] for cup in catalogue if cup.get('default')), catalogue[0]['id'])
DIST.mkdir(exist_ok=True)
# Assemble in an empty directory so removed assets never leak into a release ZIP.
scratch=tempfile.TemporaryDirectory(dir=DIST)
work=Path(scratch.name)
OUT=work/'atelier'
OUT.mkdir()
esbuild=ROOT/'node_modules/.bin'/('esbuild.cmd' if os.name=='nt' else 'esbuild')
if not esbuild.is_file():
    raise SystemExit('Install the build dependencies with npm ci from the repository root.')
bundle=work/'atelier.bundle.js'
model_metadata = work/'cup-models.json'
model_metadata.write_text(json.dumps(models))
geometry_option = '--inject:'+str(DESIGN/'studio-cup-geometry.js') if studio else '--define:makeAtelierStudioCups=undefined'
subprocess.run([str(esbuild),str(DESIGN/'atelier.js'),'--bundle','--minify','--format=iife','--target=es2022',
                '--alias:#atelier-cup-models='+str(model_metadata),geometry_option,
                *(['--alias:#atelier-tablet='+str(DESIGN/'studio-tablet-model.js')] if studio else []),
                '--outfile='+str(bundle)],cwd=ROOT,check=True)
def replace(source,old,new):
    if old not in source: raise ValueError('Integration hook not found: '+old[:90])
    return source.replace(old,new)
source=(DESIGN/'options.template.html').read_text()
base=re.search(r'<script>\n(const NS=.*?)</script>',source,re.S).group(1).split('const controllers=[];')[0]
base=base.replace('Simulated pressure, flow and temperature over thirty seconds','Live pressure, flow and temperature over the shot').replace('Start a simulated shot to see live traces','Start a shot to see live traces')
source=re.sub(r'<script>\nconst NS=.*?</script>','',source,flags=re.S)
source=re.sub(r'<section class="direction">.*?</section>',lambda m:m.group(0) if 'data-option="atelier"' in m.group(0) else '',source,flags=re.S)
for pattern in [r'<nav class="choices".*?</nav>',r'<div class="caption">.*?</div>',r'<div class="source-notes">.*?</div>',r'<p class="(?:footnote|gallery-note)">.*?</p>']:
    source=re.sub(pattern,'',source,flags=re.S)
source=source.replace('__CONTROL_STYLES__','').replace('<script>__CONTROLS__</script>','').replace('<script>__ATELIER_BUNDLE__</script>','<script src="atelier.js" defer></script>')
source=source.replace('<html lang="en">','<html lang="en" data-atelier-boot>')
source=source.replace('</head>','<style>'+(ROOT/'skin/startup.css').read_text()+'</style><script>'+(ROOT/'skin/startup-model.js').read_text()+(ROOT/'skin/startup.js').read_text()+'</script></head>')
source=source.replace('<body>','<body>'+(ROOT/'skin/startup-screen.html').read_text())
source=source.replace('<head>','<head><script>window.DECAID_NATIVE=true;'+(ROOT/'skin/motion-accessibility.js').read_text()+'</script>')
source=source.replace('<main id="board">','<main id="board" inert>'+(DESIGN/'motion-options-panel.html').read_text())
source=source.replace('assets/de1-cad-render.png','assets/de1-poster.png')
source=source.replace('__CAD_DATA__',base64.b64encode(gzip.compress((machine_assets/'de1-web.glb').read_bytes(),9,mtime=0)).decode())
images=[]
for cup in catalogue:
    cup_id = cup['id']
    path=DESIGN/'assets/cups/previews'/(cup_id+'.webp')
    images.append('<img data-cup-id="'+cup['id']+'" style="--cup-image-scale:'+str(cup.get('imageScale',1))+'" alt="" src="data:image/webp;base64,'+base64.b64encode(path.read_bytes()).decode()+'">')
    texture = DESIGN/'assets/cups/textures'/(cup_id+'.webp')
    if texture.is_file():
        images.append('<img data-cup-texture="'+cup_id+'" alt="" src="data:image/webp;base64,'+base64.b64encode(texture.read_bytes()).decode()+'">')
source=source.replace('</main>','</main><div id="cup-assets" hidden>'+''.join(images)+'</div>')
controls=(DESIGN/'controls.js').read_text()
controls=re.sub(r'const profiles = \[.*?\];','const profiles=[];',controls,count=1,flags=re.S)
controls=replace(controls,'function pulse(element){','function pulse(element){if(!element)return;')
controls=replace(controls,'function renderHardware(){','function renderHardware(){if(window.decaidGateway)return window.decaidGateway.renderHardware();')
controls=replace(controls,'function openScale(){','function openScale(){if(window.decaidGateway){window.decaidGateway.openDevices("scale");return;}')
controls=replace(controls,"if(Math.abs(hardware.temperature-event.detail.temperature)>.1)warmUp", "if(!window.DECAID_NATIVE&&Math.abs(hardware.temperature-event.detail.temperature)>.1)warmUp")
controls=replace(controls,"notify(p.name+' selected');",'')
controls=replace(controls,"notify(event.detail.short+' selected');",'')
controls=replace(controls,'renderFavourites();warmUp();','renderFavourites();')
controls=replace(controls,"if(hardware.machine==='ready'&&hardware.scale!=='connected'","if(!window.DECAID_NATIVE&&hardware.machine==='ready'&&hardware.scale!=='connected'")
controls=replace(controls,'(target-25)/35','Math.max(0,Math.min(1,(target-Number(range.min))/(Number(range.max)-Number(range.min))))')
controls="function htmlText(value){const node=document.createElement('span');node.textContent=String(value??'');return node.innerHTML;}\n"+controls
controls=controls.replace(">'+p.name+'<",">'+htmlText(p.name)+'<").replace('+p.note+','+htmlText(p.note)+').replace("(p?p.short:'Add profile')","(p?htmlText(p.short):'Add profile')").replace("=event.detail.name+' <i>","=htmlText(event.detail.name)+' <i>")
controls=replace(controls,'if(wasRunning&&!running&&time>=30)','if(!window.DECAID_NATIVE&&wasRunning&&!running&&time>=30)')
service=(DESIGN/'service-controls.js').read_text()
service=replace(service,'function start(next,screenOption){','function start(next,screenOption){if(window.decaidGateway)return window.decaidGateway.command(mode===next?"idle":next);')
service=replace(service,"function stop(reason='manual'){", "function stop(reason='manual'){if(window.decaidGateway&&reason!=='snapshot')return reason==='pagehide'?false:window.decaidGateway.command('idle');")
service=replace(service,"if(mode&&(!machineReady()||brewing()))", "if(!window.DECAID_NATIVE&&mode&&(!machineReady()||brewing()))")
service=replace(service,"window.decaidService={isActive:", "function reflect(next,elapsed=0){if(next===mode)return;if(!next){stop('snapshot');return;}clearInterval(timer);mode=next;owner=controllers[0];started=performance.now()-elapsed*1000;render();emit('snapshot');timer=setInterval(render,250);}\n window.decaidService={reflect,isActive:")
service=service.replace("status.textContent='Simulated '+", "status.textContent='Decaid '+")
styles='\n'.join((DESIGN/p).read_text() for p in ['controls.css','cup-picker.css','cup-editor.css','motion-options.css'])
style_code='const skinStyle=document.createElement("style");skinStyle.textContent='+json.dumps(styles)+';document.head.append(skinStyle);\n'
transfer_origin=os.environ.get('ATELIER_CUP_TRANSFER_ORIGIN','https://cups.coffeeianism.com').rstrip('/')
if transfer_origin and not re.fullmatch(r'https://[a-zA-Z0-9.-]+(?::[0-9]+)?',transfer_origin):
    raise ValueError('ATELIER_CUP_TRANSFER_ORIGIN must be an HTTPS origin without a path')
code=('window.AtelierCupTransferOrigin='+json.dumps(transfer_origin)+';\n' if transfer_origin else '')+base+(ROOT/'skin/native-core.js').read_text()+'\n'+(ROOT/'skin/profile-draft.js').read_text()+'\nwindow.decaidDefaultCup='+json.dumps(default_cup)+';\nwindow.decaidCups='+json.dumps(catalogue)+';\n'+(ROOT/'skin/cup-format.js').read_text()+'\n'+(ROOT/'skin/custom-cups.js').read_text()+'\n'+(ROOT/'skin/cup-sizes.js').read_text()+'\n'+(ROOT/'skin/cup-mesh-store.js').read_text()+'\n'+style_code+controls
if studio:
    code+='\n'+(ROOT/'skin/studio-tablet.js').read_text()
for name in ['favourite-sort.js','cup-picker.js','cup-editor.js']:
    code+='\n'+(DESIGN/name).read_text()
code+='\n'+service+'\n'+(DESIGN/'power-controls.js').read_text()+'\n'+(ROOT/'skin/decaid-client.js').read_text()+'\n'+(ROOT/'skin/translations.js').read_text()+'\n'+(ROOT/'skin/local-preferences.js').read_text()+'\n'+(ROOT/'skin/gateway.js').read_text()+'\n'+(ROOT/'skin/grinder-sync.js').read_text()+'\n'+(ROOT/'skin/tablet-layout.js').read_text()+'\n'+(ROOT/'skin/group-head.js').read_text()+'\n'+(ROOT/'skin/profile-editor.js').read_text()+'\n'+(ROOT/'skin/quote-library.js').read_text()+'\n'+(ROOT/'skin/quote-style.js').read_text()+'\n'+(ROOT/'skin/sleep-clock.js').read_text()+'\nconst tabletStyle=document.createElement("style");tabletStyle.textContent='+json.dumps('\n'.join((ROOT/'skin'/name).read_text() for name in ['tablet.css','input-interactions.css','profile-editor.css','sleep-typography.css','sleep-clock.css','service-settings.css','haptics.css','settings-shell.css','local-settings.css','sidebar-appearance.css','status-layout.css','scale-controls.css','model-interaction-settings.css','graph-interaction.css','graph-appearance.css','view-switcher.css','dye-integration.css','maintenance-settings.css','support-settings.css','champagne-theme.css','yield-appearance.css','yield-dynamics.css','pixel-yield.css','yield-number.css','profile-confirmation.css','shot-visual.css','completion-glow.css','completion-messages.css','shot-summary.css','cup-behaviour.css','cup-collection.css','cup-workshop.css','cup-mesh-editor.css','cup-transfer.css','host-upgrade.css','settings-spacing.css','machine-appearance.css','machine-equipment.css','scene-lighting-settings.css','water-alert.css','font-picker.css','colour-wheel.css','settings-feedback.css','close-controls.css','atelier-themes.css','overlay-motion.css','settings-search-history.css','settings-preview-layout.css','dashboard-layout.css']))+';document.head.append(tabletStyle);\n'+(DESIGN/'motion-options.js').read_text().replace("const root = document.getElementById('board');","const root = document.body;")+'\n'+(ROOT/'skin/service-settings.js').read_text()+'\n'+(ROOT/'skin/haptics.js').read_text()+'\n'+(ROOT/'skin/settings-model.js').read_text()+'\n'+(ROOT/'skin/graph-appearance.js').read_text()+'\n'+(ROOT/'skin/graph-interaction.js').read_text()+'\n'+(ROOT/'skin/view-switcher.js').read_text()+'\n'+(ROOT/'skin/local-settings.js').read_text()+'\n'+(ROOT/'skin/status-layout.js').read_text()+'\n'+(ROOT/'skin/scale-controls.js').read_text()+'\n'+(ROOT/'skin/model-interaction-settings.js').read_text()+'\n'+(ROOT/'skin/dye-integration.js').read_text()+'\n'+(ROOT/'skin/maintenance-settings.js').read_text()+'\n'+(ROOT/'skin/support-settings.js').read_text()+'\n'+(ROOT/'skin/shot-visual.js').read_text()+'\n'+(ROOT/'skin/yield-appearance.js').read_text()+'\n'+(ROOT/'skin/yield-dynamics.js').read_text()+'\n'+(DESIGN/'pixel-yield-renderer.js').read_text()+'\n'+(ROOT/'skin/pixel-yield.js').read_text()+'\n'+(ROOT/'skin/completion-glow.js').read_text()+'\n'+(ROOT/'skin/completion-messages.js').read_text()+'\n'+(ROOT/'skin/shot-summary.js').read_text()+'\n'+(ROOT/'skin/cup-behaviour.js').read_text()+'\n'+(ROOT/'skin/cup-collection.js').read_text()+'\n'+(ROOT/'skin/cup-workshop.js').read_text()+'\n'+(ROOT/'skin/cup-mesh-editor.js').read_text()+'\n'+(ROOT/'skin/vendor/qrcode.js').read_text()+'\n'+(ROOT/'skin/cup-transfer.js').read_text()+'\n'+(ROOT/'skin/sidebar-appearance.js').read_text()+'\n'+(ROOT/'skin/machine-appearance.js').read_text()+'\n'+(ROOT/'skin/machine-equipment-settings.js').read_text()+'\n'+(ROOT/'skin/scene-lighting-settings.js').read_text()+'\n'+(ROOT/'skin/atelier-themes.js').read_text()+'\n'+(ROOT/'skin/water-alert.js').read_text()+'\n'+(ROOT/'skin/shot-history-data.js').read_text()+'\n'+(ROOT/'skin/host-upgrade.js').read_text()+'\n'+(ROOT/'skin/yield-number.js').read_text()+'\n'+(ROOT/'skin/profile-confirmation.js').read_text()+'\n'+(ROOT/'skin/startup-settings.js').read_text()+'\n'+(ROOT/'skin/recipe-management.js').read_text()+'\n'+(ROOT/'skin/settings-reset.js').read_text()+'\n'+(ROOT/'skin/settings-shell.js').read_text()+'\n'+(ROOT/'skin/settings-search-history.js').read_text()+'\n'+(ROOT/'skin/settings-preview-layout.js').read_text()+'\n'+(ROOT/'skin/font-picker.js').read_text()+'\n'+(ROOT/'skin/colour-wheel.js').read_text()+'\n'+(ROOT/'skin/settings-feedback.js').read_text()+'\n'+(ROOT/'skin/close-controls.js').read_text()+'\n'+bundle.read_text()
code+='\n'+(ROOT/'skin/brew-temperature.js').read_text()
code+='\n'+(ROOT/'skin/input-interactions.js').read_text()+'\n'+(ROOT/'skin/motion-accessibility-settings.js').read_text()+'\nwindow.decaidStartup.ready();\n'
(work/'native-skin.js').write_text(code)
subprocess.run([str(esbuild),str(work/'native-skin.js'),'--minify','--target=es2022','--outfile='+str(OUT/'atelier.js')],check=True)
(OUT/'index.html').write_text(source)
(OUT/'assets').mkdir(exist_ok=True)
(OUT/'assets/cups/models').mkdir(parents=True)
for cup_id, spec in models.items():
    path = Path('assets/cups/models')/(cup_id+'.glb')
    if path.as_posix() != spec['url']:
        raise ValueError('Unexpected model URL for '+cup_id)
    shutil.copyfile(DESIGN/path, OUT/path)
if studio:
    shutil.copytree(DESIGN/'assets/tablets',OUT/'assets/tablets',dirs_exist_ok=True)
shutil.copytree(DESIGN/'assets/fonts',OUT/'assets/fonts',dirs_exist_ok=True)
shutil.copyfile(machine_assets/'de1-cad-render.png',OUT/'assets/de1-poster.png')
manifest={'id':'decaidplus-atelier','name':'Atelier','version':'0.9.92','description':'Atelier tablet interface, connected to Decaid machine and scale services.','author':'coffeeianism'}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
if not studio:
    public_edition = ROOT/'publishing/public-edition'
    notices = public_edition if public_edition.is_dir() else ROOT
    for name in ('LICENSE', 'NOTICE'):
        shutil.copyfile(notices/name, OUT/name)
shutil.copyfile(ROOT/'skin/vendor/QRCODE-LICENSE.txt',OUT/'QRCODE-LICENSE.txt')
shutil.copyfile(ROOT/'skin/STREAMLINE-NOTICE.txt',OUT/'STREAMLINE-NOTICE.txt')
shutil.copyfile(ROOT/'skin/vendor/STREAMLINE-COPYING.txt',OUT/'STREAMLINE-COPYING.txt')
shutil.copyfile(DESIGN/'vendor/THREE-LICENSE.txt',OUT/'THREE-LICENSE.txt')
shutil.copyfile(DESIGN/'assets/ATTRIBUTION.md',OUT/'CAD-ATTRIBUTION.md')
package=f"{edition}-{manifest['version']}.zip"
with zipfile.ZipFile(work/package,'w',zipfile.ZIP_DEFLATED) as archive:
    for path in sorted(OUT.rglob('*')):
        if path.is_file():
            entry=zipfile.ZipInfo(path.relative_to(OUT).as_posix())
            entry.create_system=3
            entry.external_attr=0o100644 << 16
            archive.writestr(entry,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
# Replace the preview as a directory, so switching editions/versions cannot retain old meshes.
preview = DIST/edition
previous = work/'previous-preview'
if preview.exists():
    preview.rename(previous)
try:
    OUT.rename(preview)
except OSError:
    if previous.exists() and not preview.exists():
        previous.rename(preview)
    raise
(work/package).replace(DIST/package)
scratch.cleanup()
print('Built',DIST/package)
