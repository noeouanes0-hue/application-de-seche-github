#!/bin/sh
# Usage : ./version.sh 5   (à lancer avant chaque mise en ligne, évite de mélanger anciens et nouveaux fichiers)
sed -i -E "s#((from |import )'\./[a-z]+\.js)(\?v=[0-9]+)?'#\1?v=$1'#g" js/*.js
sed -i -E "s#(js/app\.js|css/style\.css)(\?v=[0-9]+)?\"#\1?v=$1\"#g" index.html
sed -i -E "s#etiage-[0-9]+#etiage-$1#" sw.js
