"""Stamp media URLs with content hashes in sw.js and js/app.js. Run before each release."""
import hashlib,os,re,json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files=sorted(['a/'+f for f in os.listdir(R+'/a')]+['js/pdf/'+f for f in os.listdir(R+'/js/pdf')])
mv={f:hashlib.md5(open(R+'/'+f,'rb').read()).hexdigest()[:8] for f in files}
sw=open(R+'/sw.js').read()
sw=re.sub(r'const MEDIA=\[.*?\];','const MEDIA='+json.dumps([f+'?v='+mv[f] for f in files])+';',sw,flags=re.S)
open(R+'/sw.js','w').write(sw)
app=open(R+'/js/app.js').read()
app=re.sub(r'const MV=\{.*?\};','const MV='+json.dumps(mv,separators=(',',':'))+';',app,count=1,flags=re.S)
open(R+'/js/app.js','w').write(app)
print(len(files),'media files stamped')
