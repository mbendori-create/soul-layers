js = open('out.js', encoding='utf-8').read().replace('</script', '<\\/script')
open('page.html', 'w', encoding='utf-8').write(open('src/page.html', encoding='utf-8').read().replace('/*JS*/', js, 1))
