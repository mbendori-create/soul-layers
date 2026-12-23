import re
b='/tmp/claude-0/s/198201313084/scratchpad/verify/'
s=open(b+'src/soul_architecture_360_pro.html',encoding='utf-8').read(); f=open(b+'f2/src/app.html',encoding='utf-8').read()
i=f.index('function tidy(geo'); t=f[i:f.index('\n}\n',i)+2]
inj=open(b+'probe/inject.html',encoding='utf-8').read().replace('/*TIDY*/',t)
a='if(/dbg/.test(location.hash)) window.__soul = '; assert s.count(a)==1; s=s.replace(a,'window.__soul = ')
a='else if(!/dbg/.test(location.hash) || /intro/.test(location.hash)) startIntro();'; assert s.count(a)==1; s=s.replace(a,'')
k=s.rindex('</body>'); s=s[:k]+inj+s[k:]
s=re.sub(r'<title>.*?</title>','<title>בדיקת חלקות: רבדי הנשמה</title>\n<meta name="claude:search" content="A Hebrew test page. It draws a 3D model of glowing layers in two versions in turns, measures how long each takes on the viewer\'s own device, and shows the times side by side with a switch between the two.">',s,count=1,flags=re.S)
open(b+'probe/index.html','w',encoding='utf-8').write(s); print(len(s))
