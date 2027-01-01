/* Hindi for menus, buttons and the main messages. Move letters and the longer guides stay in English. */
(()=>{
let lang='en';try{lang=JSON.parse(localStorage.getItem('cl.lang'))||'en'}catch{}
if(lang!=='hi')return;
const T={'Scramble':'मिलाएँ नहीं, बिखेरें','Auto-solve':'अपने-आप हल','Best hint':'सबसे अच्छा संकेत','Undo':'वापस','Redo':'फिर से','Reset':'रीसेट','Reset view':'नज़ारा रीसेट','Turn speed':'घुमाने की गति','Layer':'परत',
'Outer face':'बाहरी परत','Middle':'बीच की परत','Swipe on the cube to turn a layer. Drag the background to look around.':'परत घुमाने के लिए क्यूब पर उंगली फेरें। चारों ओर देखने के लिए खाली जगह खींचें।',
'very slow':'बहुत धीमी','slow':'धीमी','relaxed':'आराम से','normal':'सामान्य','quick':'तेज़','fast':'ज़्यादा तेज़','faster':'और तेज़','very fast':'बहुत तेज़','instant steps':'तुरंत','turbo':'टर्बो',
'Play':'खेलें','Solve':'हल करें','My cube':'मेरा क्यूब','Timer':'टाइमर','Learn':'सीखें','Settings':'सेटिंग','Method':'तरीका','Start with':'शुरुआत','Show solution':'हल दिखाएँ','Next step hint':'अगले कदम का संकेत',
'Shortest computer solve':'कंप्यूटर का छोटा हल','Beginner, layer by layer':'शुरुआती, परत दर परत','Learn it: step by step':'सीखें: कदम दर कदम','CFOP style (pairs)':'CFOP (जोड़े)','Reduction':'रिडक्शन',
'white first':'पहले सफ़ेद','red first':'पहले लाल','green first':'पहले हरा','yellow first':'पहले पीला','orange first':'पहले नारंगी','blue first':'पहले नीला',
'📷 Scan with camera':'📷 कैमरे से स्कैन','Check & solve':'जाँचें और हल करें','Reset to solved':'हल की हुई स्थिति','15 s inspection':'15 सेकंड निरीक्षण','New scramble':'नया स्क्रैम्बल','Delete last':'आखिरी हटाएँ',
'Daily scramble':'आज का स्क्रैम्बल','Save backup':'बैकअप सहेजें','Restore backup':'बैकअप वापस लाएँ','Theme':'थीम','Choose…':'चुनें…','Metallic shine':'धातु जैसी चमक','Language':'भाषा','Turn sounds':'घुमाने की आवाज़','Vibration':'कंपन',
'Vibration works on Android, not on iPhone.':'कंपन Android पर चलता है, iPhone पर नहीं।','Cubes':'क्यूब','Shapes and more':'आकार और अन्य','Install':'इंस्टॉल','▶ Play':'▶ चलाएँ','⏸ Pause':'⏸ रोकें',
'Solving…':'हल निकाल रहे हैं…','Already solved':'पहले से हल है','Cube changed. Try again':'क्यूब बदल गया। फिर कोशिश करें','Nothing to undo':'वापस करने को कुछ नहीं','Nothing to redo':'दोहराने को कुछ नहीं','Solved':'हल हो गया',
'Trainer: all OLL and PLL cases':'ट्रेनर: सभी OLL और PLL','Random case':'कोई भी केस','Show the moves':'चालें दिखाएँ','Start timer':'टाइमर शुरू','Stop':'रोकें','Mark learned':'सीख लिया','Unmark learned':'निशान हटाएँ','Only cases I have not learned':'सिर्फ़ वे जो नहीं सीखे',
'Fold':'मोड़ें','360° spin':'360° घुमाव','Back view':'पीछे का नज़ारा','Unfold':'वापस मोड़ें','Back to start':'शुरू पर लौटें','Flip over':'पलटें','Straighten':'सीधा करें','Split':'अलग करें','Two stars':'दो तारे','Cube':'क्यूब','Turning: +':'घुमाव: +','Turning: −':'घुमाव: −'};
T.Scramble='स्क्रैम्बल';
T['Swipe on the puzzle to turn a layer. Drag the background, or use two fingers, to look around.']='परत घुमाने के लिए क्यूब पर उंगली फेरें। चारों ओर देखने के लिए खाली जगह खींचें या दो उंगलियाँ इस्तेमाल करें।';
document.documentElement.lang='hi';
const one=n=>{const k=n.nodeValue.trim();if(Object.hasOwn(T,k))n.nodeValue=n.nodeValue.replace(k,T[k])};
const walk=root=>{if(root.nodeType===3)return one(root);const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))one(n)};
walk(document.body);
new MutationObserver(list=>{for(const m of list)if(m.type==='characterData')one(m.target);else m.addedNodes.forEach(walk)}).observe(document.body,{childList:true,characterData:true,subtree:true});
})();
