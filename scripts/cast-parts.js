// Additional paper-doll pieces for the existing player idle track.
// Loaded only by build-player-sprites.mjs in its isolated drawing context.
globalThis.paintCast = function ({box, line, sheet, idle}) {
  const ink = "#291e26";
  const hair = {
    umber:["#482933","#7b4934","#b7704b"],
    soot:["#28222d","#41333c","#655057"],
    copper:["#662d2a","#a64a2b","#e68a46"],
    straw:["#8a492d","#d5934d","#f7cf75"],
    ash:["#4e4144","#877573","#b9a49a"],
    silver:["#65585b","#bcb0a2","#fff0cc"],
  };
  const skin = {
    rose:["#974b3a","#df8763","#ffc096"],
    tan:["#804135","#b86746","#eaa46f"],
    deep:["#562d2a","#8b4735","#bb6d46"],
    pale:["#b26453","#f3a07d","#ffce9e"],
  };

  // Hair palette, complexion, cut and face detail. One head can serve
  // several jobs with different headwear and work clothes.
  const heads = {
    braid:["umber","tan","braid","freckles"],
    ginger:["copper","rose","tuft","moustache"],
    elder:["silver","tan","receding","longBeard"],
    crop:["ash","deep","tail","scar"],
    tracker:["umber","tan","tuft","beard"],
    fringe:["soot","pale","swept","brow"],
    curls:["soot","deep","bun","freckles"],
    whiskers:["ash","rose","receding","moustache"],
    courier:["straw","rose","tuft","freckles"],
    crone:["silver","pale","braid","lines"],
    scruff:["soot","tan","ragged","stubble"],
    flax:["straw","pale","tail","brow"],
    grizzled:["ash","tan","ragged","beard"],
    auburn:["copper","pale","bun","freckles"],
  };
  function stamp(x,y,rows,colors) {
    rows.forEach((row,j)=>[...row].forEach((key,i)=>{
      if (key!==".") box(x+i,y+j,1,1,key==="#"?ink:colors[key]);
    }));
  }
  function face(p,name) {
    const [tone,complexion,cut,detail]=heads[name];
    const [a,b,c]=hair[tone], [s,t,u]=skin[complexion];
    const y=5+p.dy;
    const colors={a,b,c,s,t,u,w:"#fff5ca",g:"#fbbd56"};
    const draw=(x,h,pattern)=>stamp(x,y+h,pattern,colors);
    if(cut==="braid" || cut==="tail"){
      draw(12,8,["...####..","..#abbc#.",".#abbcba#",".#abbbaa#","#abbbaa#.","#ababa#..",".#aba#...",".#aga#...",".#ggg#...","..#ba#...","..#aba#..",".#bbaa#..",".#aba#...","..###...."]);
      if(cut==="braid") draw(12,15,[".#ccb#",".#bba#","..#bc#",".#cba#",".#abb#","..#cb#","..#gg#","..#aa#","...##."]);
    }
    if(cut==="bun") draw(11,0,["...####..","..#bcbb#.",".#bccbbb#","#bcbbaab#","#bbbbaaa#",".#abaaag#","..#aagg#.","...####.."]);
    draw(15,0,[
      ".......######.......",
      ".....##bbccbb##.....",
      "...##bccbbbbbba#....",
      "..#bcbbbbbbaabba#...",
      "..#bbbbaaaabbbbaa#..",
      ".#bbbaabbcbbaabba#..",
      ".#abaabbbbaauuta##..",
      ".#aaabbbaatuuuuu#...",
      ".#abbaaautuuuuuu#...",
      "..#aaaautuuuuuuu#...",
      "..#aa#tt#tuuuuuu#...",
      "..#aa#us#tuuuuuuu#..",
      "...#a#utstuuuuuuut#.",
      "...#aa#tsstttuuuu##.",
      "....#aa##stttuuuu#..",
      "....#a#..#stuuuu#...",
      ".....#...#sstuuu#...",
      "..........##sstt#...",
      "............####....",
    ]);
    if(cut==="tuft"||cut==="ragged"){
      draw(13,0,[".....###....###.....","....#abb####cbb##...","..##bbccbbbbaabcb##.","..#babbbbbaccbbbbb#.","##aabbbaabbbbbbbba##",".#abbbaabbbaaabbbba#","..#aabbaaa#tt#abbba#","..#aaabaa#....#aa##.","..#a#aaa#......##..."]);
    }
    if(cut==="swept") draw(15,1,[".....##bbccbbbb#...","...##bbccbbbaaab#..","..#ccbbbbbbaabbaa#.","..#bbaabccbbbbaaba#","..#abbcbbbbbaabbba#","..#abbbbaaaabbbba#.","...#aaabaabbbbaa#..","...#baaa#abba###...","...#aaa#aba##......","....#a#aaa#........",".....#.##.........."]);
    if(cut==="receding") draw(23,1,["..#####..",".#ttuuu#.","#tuuuuuu#","#tuuuuuu#","ttuuuuuut#","tuuuuuuuu#","tuuuuuuuu#","tuuuuuuuu#"]);
    if(cut==="bun")draw(17,4,["..#bcbbccbbcb#.","..#bbabbbabbb#.","..#ba#aba#aba#.","...##.###.##..."]);
    // Eyes and chin stay in the same register for all hats and beards.
    box(27,y+9,4,1,a);
    if(detail==="scar"||detail==="brow"||detail==="stubble") box(29,y+10,2,1,ink);
    if(p.blink) box(28,y+12,3,1,ink);
    else { box(28,y+10,3,3,ink);box(28,y+10,1,2,"#fff8df"); }
    box(30,y+15,2,1,s);
    if(detail==="freckles"){box(26,y+13,1,1,s);box(28,y+14,1,1,s);}
    if(detail==="lines"||detail==="longBeard"){box(26,y+11,1,2,s);box(28,y+13,2,1,t);}
    if(detail==="scar") line(25,y+9,27,y+14,"#d98f72");
    if(detail==="beard"||detail==="longBeard"){
      draw(23,12,["#ba........","#bba...###.","#bbabbaaca#",".#abbbbaa#.","..#abacba#.","...#abbaa#.","....#bba#..",".....###..."]);
      if(detail==="longBeard")draw(26,17,[".bccba#",".abbca#",".#bba#.","..#cba#","..#ba#.","...##.."]);
    }
    if(detail==="moustache")draw(26,13,["...####..",".##cbbba#","#bcba#aa#","#baa#..##",".##......"]);
    if(detail==="stubble")draw(24,13,["a.......",".a.a.a..","..a...a.",".a..a.a.","..aa.a..","....##.."]);
  }

  const hats={
    kerchief:["#356e56","#5e9b64","#b6cc7a","wrap"],
    scarf:["#7d3531","#bb5040","#ef9161","wrap"],
    watch:["#344252","#657a88","#a5bac0","helm"],
    hood:["#293347","#46516a","#758199","hood"],
    mossHood:["#344332","#567143","#93a255","hood"],
    cowl:["#422f45","#715470","#aa798c","hood"],
    rag:["#503333","#874638","#c36b45","rag"],
    baker:["#958576","#dbc9a7","#fff1cb","cap"],
    cap:["#50392f","#946340","#d69a50","cap"],
    harvest:["#915636","#d5984b","#f4cf70","straw"],
    goggles:["#52312b","#975f32","#d1a159","goggles"],
    glasses:["#72482c","#ca8537","#ffd982","glasses"],
  };
  function headwear(p,name){
    const [a,b,c,shape]=hats[name],y=5+p.dy;
    const draw=(x,h,pattern)=>stamp(x,y+h,pattern,{a,b,c,g:"#ffe29c",v:"#9ed4ce",l:"#49566a"});
    if(shape==="hood"){
      draw(11,-2,[".........########.......","......###bbccbbbb##.....",".....#abccbbbbbbbba#....","....#bbcbbbaaaaabbba#...","...#abbbbbaabbcbbbbba#..","...#bbbbabbccbbbbbbbaa#.","..#abbabbcbbbbbaaaaaba#.","..#bbabbcbbbaa#####aaa#.","..#ababcbbba##.....####.","..#aabbcbaa#............","..#abbcbba#.............","..#abbcbaa#.............",".#aabbbba#..............",".#abbcbba#..............",".#aabbcba#..............","#aabbcbbaa#.............","#abbcbbbaaa#............",".#aabbbbbaa##...........","..##aaabbbbba##.........","....###aaaaabbb#........",".......#########........"]);
    }else if(shape==="helm"||shape==="cap"||shape==="straw"){
      draw(14,-2,[".......######.......",".....##bbccbb##.....","...##bccbbbbbba#....","..#bccbbbbbabbba#...",".#abbbbbbbaaaabba#..",".#abbbaaaaabbbaaa#..","#aaaaaaaaaaaaaaaaa#.","#bccccccbbbbbbbbbbb#","####################"]);
      if(shape==="straw")draw(11,4,["..####aaaaaaaaaaaaaaa###..",".#bbbcccccccbbbbbbbbbbbba#","#ccbbbbbaaaaaaaaaaaaaaaab#",".########################."]);
      if(shape==="helm"){draw(16,6,["#bccccbbbbbbbbbba#","#bba##############","#bba#.............","#bga#.............",".#ba#.............",".#ba#.............","..##.............."]);box(25,y,2,5,c);}
    }else if(shape==="wrap"||shape==="rag"){
      draw(13,0,["........#######.....",".....###bccbbba##...","....#bbccbbbbbbaa#..","...#bbbbbaaaaabbba#.","..#aabbcccbbbbbbaa#.","..#bbbbbbaaaaaaabb#.",".#aabaaaa#######aa#.","#bbb#####.......##..","##ba#...............",".#ab#...............",".#bba#..............","#bba#...............","####................"]);
      if(shape==="rag"){box(22,y+3,5,1,"#d89967");box(24,y+2,1,3,"#d89967");}
    }else if(shape==="glasses"){
      draw(23,10,["....#ccc#.","bbbb#v.lv#","....#lll#.",".....###.."]);
    }else if(shape==="goggles"){
      draw(15,3,[".........####..####","######aaa#vvb##bvb#","bbbbbbbb#vvlb##llb#","#########llla##lla#",".........####..####"]);
    }
  }
  const coats={
    hide:["#512f2b","#95502e","#cd7840"],
    linen:["#9d7960","#d4bc90","#ffe4ac"],
    mail:["#344055","#56697c","#9caebb"],
    mantle:["#513653","#76516a","#ac7087"],
    tatters:["#48332f","#714738","#aa7550"],
    vest:["#59392a","#805635","#c59662"],
    shawl:["#17483e","#39805c","#96b96b"],
    cloak:["#283044","#3a4a5e","#657991"],
    ochre:["#93592f","#c88b38","#f5c974"],
  };
  function coat(p,name){
    const [a,b,c]=coats[name], y=26+p.dy;
    const hem=name==="mantle"||name==="linen"||name==="shawl"?9:name==="tatters"?5:3;
    const apron=name==="linen"||name==="hide";
    const width=apron?9:12, x=apron?22:19;
    for(let j=y;j<=37+hem;j++){
      const f=j>37?Math.floor((j-36)/3):0;
      box(x-f,j,width+f+1,1,ink);
      box(x+1-f,j,width+f-1,1,j===37+hem?a:b);
      box(x+2-f,j,2,1,a);
      box(x+width-3,j,2,1,c);
    }
    if (name==="mail"){
      for(let row=0;row<4;row++)for(let i=0;i<3;i++)
        box(22+i*3+row%2,y+row*2,2,1,c);
    }
    if(name==="tatters"){
      box(24,30,5,4,"#ab8061");box(25,30,1,4,a);box(27,30,1,4,a);
      box(29,41,3,2,ink);box(20,42,3,1,ink);
    }
    if(name==="cloak"||name==="mantle"||name==="shawl"){
      line(17,y-1,26,y+4,ink,4);line(17,y-1,26,y+4,b,3);line(18,y-2,27,y+3,c);
      box(26,y+2,3,3,"#e7ab56");
    }
    if(!apron){
      line(21,y,29,35,ink,3);line(21,y,29,35,"#955535",2);
      box(19,35,13,3,ink);box(20,36,11,1,"#955535");box(27,35,3,3,"#e7ab56");box(28,36,1,1,ink);
    }else{
      box(23,35,7,5,a);box(24,36,5,3,b);box(23,35,7,1,c);
    }
  }

  const props={
    herbs:["....g....G..",".G.gG..gG...",".ggg..Gg..g.","..GGg.K.GGg.","....gggg....",".....gg.....","....bbb.....",".....gg....."],
    loaf:["...#######..","..#YyyYyyY#.",".#YYyyYyyYy#","#yYyyYyyYyb#","#byyyybybb#.",".#########.."],
    book:["..#######.",".#pppppp#.","#a######g#","#agrrrrrg#","#agrYrrrg#","#agrYYrrg#","#agrrrrrg#","#agrrrrrg#","#a######g#",".#pppppp#.","..#######."],
    hammer:["..########..",".#pwwwwwll#.",".#wlllllla#.","..###bb###..","....#yb#....","....#yb#....","....#yb#....","....#yb#....","....#yb#....","....#ab#....",".....##....."],
    coil:["...#####....","..#yyyyy#...",".#yb###by#..","#yb#yby#by#.","#by#y#y#yb#.","#yb#yby#by#.",".#ybbbbbby#.","..#yybyyy#..","...##b###...","....#y#....."],
    satchel:["...######...","..#byyyyb#..",".#bbbbbbbb#.","#yyyyyyyyyb#","#bbbbbbbbba#","#aabbYYbbaa#","#babbaabbbb#","#babbabbbba#","#bbbbbbbbba#",".##########."],
    basket:["..rr...gg...","ggrr.ggyyrg.","#yyyyyyyyyy#",".#bbbbbbba#.",".#yybybyyb#.","..#bbbbba#..","...######..."],
    parcel:["..########..",".#ppppYppp#.","#pppppYppp#.","#YYYYYYYYY#.","#pppppYppp#.","#yyyyyYyyy#.",".#########.."],
    pouch:["....##....","...#by#...",".##byyb##.","#byyyyyyb#",".#bbbbbb#.",".#yyYyyb#.","..######.."],
    lantern:["....###....","...#...#...","..#######..",".#byyyyyb#.","..#YpppY#..","..#YpppY#..","..#YpppY#..",".#byyyyyb#.","..#######.."],
    pouchKnife:[".##.......","#yb#......",".#bb#.....","..#ab#....","..#YYY#...","...#la#...","....#la#..",".....#a#..","......##.."],
  };
  function prop(p,name){
    const y=36+p.dy;
    const offset=name==="hammer"?-9:name==="herbs"||name==="loaf"||name==="basket"?-6:-3;
    stamp(29,y+offset,props[name],{a:"#50342d",b:"#915433",y:"#d99248",Y:"#ffc961",l:"#596170",w:"#a1b5b9",p:"#ffe0ae",r:"#bd4837",g:"#366239",G:"#96c94f",K:"#e9ceef"});
    if(name==="hammer"||name==="herbs"){box(31,y,3,3,ink);box(32,y,2,2,"#be7858");}
  }
  // All parts follow the shared idle frame order, including the blink.
  const parts={head:Object.keys(heads), hat:Object.keys(hats), coat:Object.keys(coats), prop:Object.keys(props)};
  const painters={head:face,hat:headwear,coat,prop};
  sheet("hands",Object.keys(skin),(p,tone)=>{
    const [s,t,u]=skin[tone];
    box(21,37+p.dy,3,3,u);
    box(21,39+p.dy,2,1,s);
    box(31,36+p.dy,3,3,t);
    box(31,38+p.dy,2,1,s);
  },idle);
  const strips=Object.entries(parts).flatMap(([slot,names])=>names.map(name=>({slot,name})));
  sheet("cast", strips, (p,{slot,name})=>painters[slot](p,name),idle);
  return {parts, skinTones:Object.keys(skin), complexions:Object.fromEntries(Object.entries(heads).map(([name,head])=>[name,head[1]]))};
};
