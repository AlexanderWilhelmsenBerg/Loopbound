// Coordinates are 24-pixel survey squares. Winding branches and planted
// clearings take their cues from named stops, never from a repeated room.
export const regions=[
  { // Alderwood. Apple cart road under two high spurs.
    river:[267,27,17,5,11], bridges:[169,317],
    posts:{home:[12,324],cabin:[32,322],farm:[153,355],worker:[364,165],arch:[134,164],tower:[506,82],shrine:[526,402],cache:[410,304],
      to2:[174,12],to3:[627,203],to1:[395,468],gully:[102,249],hollow:[79,73],grove:[184,302],cut:[467,235],bank:[344,373],bent:[577,271]},
    links:["home cabin gully arch hollow","gully grove farm cabin","arch to2","arch west0 east0 worker tower","worker cut to3","tower to3 bent shrine","farm grove west1 east1 cache cut","cache bank to1","bank shrine","cache shrine"],
    water:[[578,128,22,51],[172,235,28,24],[71,419,39,16],[438,82,26,40]], trees:[20,20,21,22],house:0
  },
  { // Rushfen. The raised towpath changes banks above the reed flats.
    river:[349,36,33,9,39], bridges:[96,250,389],
    posts:{to0:[211,12],to3:[627,131],cabin:[105,119],farm:[203,339],worker:[501,99],arch:[115,271],tower:[525,239],shrine:[434,437],cache:[184,431],tunnel:[130,278],
      rise:[53,217],causeway:[207,197],rushes:[548,346],ferry:[263,245],heron:[103,393]},
    links:["to0 cabin rise arch heron cache","cabin causeway ferry","arch tunnel ferry farm cache","to0 west0 east0 worker to3","ferry west1 east1 tower worker","tower rushes shrine","farm west2 east2 shrine","to3 tower"],
    water:[[68,52,44,19],[133,188,38,29],[212,282,22,19],[275,135,28,26],[566,176,25,41],[467,325,34,32],[91,342,58,21],[574,416,29,45]], trees:[20,22,20,23],house:2
  },
  { // Kingspine. The winding pass sits between two old watch lines.
    river:[266,45,15,4,81], bridges:[219,401],
    posts:{to0:[152,468],to4:[627,99],to3:[519,468],cabin:[128,380],farm:[510,365],worker:[426,218],arch:[140,86],tower:[478,74],shrine:[54,208],cache:[579,241],
      scree:[114,257],saddle:[173,204],rise:[82,312],glen:[348,302],ridge:[399,102],low:[565,324]},
    links:["to0 cabin rise scree shrine arch saddle","scree saddle west0 east0 worker ridge tower to4","tower cache low farm","to4 cache","worker low","worker glen farm to3","cabin west1 east1 glen"],
    water:[[189,313,38,29],[366,43,34,13],[431,389,42,19],[58,142,22,24]], trees:[21,21,21,20],house:1
  },
  { // Sunbreak. Mill plots sit on both banks of the old headrace.
    river:[397,20,24,6,123], bridges:[130,296],
    posts:{to0:[12,206],to1:[137,468],to2:[93,12],to4:[627,312],cabin:[189,104],farm:[221,243],worker:[514,314],arch:[529,128],tower:[301,406],shrine:[86,355],cache:[576,214],
      row:[83,211],bake:[273,142],ox:[315,303],straw:[506,407],heel:[538,256]},
    links:["to2 cabin bake west0 east0 arch cache","to0 row farm ox west1 east1 worker to4","row cabin","farm bake","row shrine to1 tower ox","tower farm","cache heel worker straw","heel to4","to1 farm"],
    water:[[191,178,42,23],[79,84,17,31],[569,389,22,27],[281,62,22,35]],trees:[22,22,20,21],house:3
  },
  { // Cinderholt. An abandoned crown road leaves the modern charcoal road.
    river:[318,28,30,4,218], bridges:[209,356],
    posts:{to2:[12,109],to3:[247,468],home:[627,258],cabin:[531,270],farm:[116,302],worker:[475,121],arch:[91,118],tower:[457,368],shrine:[188,198],cache:[514,427],tunnel:[476,369],
      kiln:[183,374],gate:[578,168],ash:[399,208],rut:[167,58],coal:[168,266]},
    links:["to2 arch rut shrine coal farm kiln to3","arch shrine west0 east0 ash worker gate home","home cabin ash","worker cabin tower","cabin gate","to3 west1 east1 tower tunnel cache","tower ash","coal kiln"],
    water:[[540,78,23,19],[195,300,17,21],[402,287,20,20],[81,409,24,31]],trees:[23,23,21,20],house:0
  },
  { // The Dry Run. Cut stone stairs and a flooded central spur.
    posts:{to1:[9,83],to4:[136,11],s0:[27,71],s1:[38,22],s2:[94,74],s3:[117,27],
      foot:[15,56],stub:[9,23],rail:[63,68],split:[64,38],lower:[94,52],stacks:[126,62],upper:[88,14],landing:[19,39],vault:[56,12]},
    links:["to1 s0 rail s2 stacks s3 to4","s0 foot landing stub","landing s1 vault","s1 split upper s3","rail split lower s2","split s3"],
    water:[[40,49,10,6],[82,35,4,5],[115,73,8,5]]
  }
]
