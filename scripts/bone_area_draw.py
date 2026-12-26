"""Outlines of the named areas of each bone, drawn on square-on pictures of this model.

Coordinates and shapes are explained in bone_area_lib.py. The borders are teaching areas, not measurements.
PAINT[card] returns the areas of the card in the order of app/bone-areas.ts; FIRST names those that keep the ground
where two areas meet.
"""
import numpy as np
from bone_area_lib import A,both,any_
PAINT={};FIRST={}
def paint(key,*first):
    def keep(f):PAINT[key]=f;FIRST[key]=first;return f
    return keep

@paint('clavicle')
def _(b):
    low=b.face((0,-1,0),.3)
    return {
     'sternal-end':-57-b.l+(b.z-38)*.25,
     'acromial-end':b.l-55,
     'conoid':both(low,b.line([(23,7,-33),(29,6,-37),(40,10,-33),(51,11,-29)],6)),
     'subclavian':both(low,b.line([(-22,-9,33),(-8,-6,20),(6,0,0),(15,4,-14)],5.5)),
     'costoclavicular':both(b.face((0,-1,-.15),.2),b.egg(-47,-13,36,9,8,8)),
    }
@paint('humerus','sulcus','lesser','head','medial-epicondyle','lateral-epicondyle')
def _(b):
    return {
     'head':both(b.side((-.8,.6,-.1),.8*28+.6*133+.1+1),b.y-114),
     'greater':both(b.poly('ly',[(-17,157),(-17,131),(-10,125),(8,125),(8,157)]),b.z+17),
     'lesser':both(b.egg(-26,135,22,11,13,11),b.face((0,0,1),-.1)),
     'sulcus':both(b.line([(-16.5,149,13),(-16,135,14),(-15,118,13),(-12,100,11)],4),b.face((0,0,1),.1)),
     'deltoid':both(b.poly('zy',[(-11,48),(7,48),(3,18),(-1,0),(-6,0),(-10,20)]),b.face((1,0,.1),.35)),
     'medial-epicondyle':both(b.ball(-10,-133,-9,12),-1-b.l),
     'lateral-epicondyle':both(b.egg(50,-126,-13,10,14,10),b.face((1,0,-.1),0)),
     'trochlea':both(b.poly('ly',[(30,-130),(6,-128),(1,-141),(3,-160),(30,-160)]),any_(b.z+10,-134-b.y)),
     'capitulum':both(b.poly('ly',[(51,-124),(33,-124),(30,-130),(30,-160),(51,-160)]),b.z+10),
    }
@paint('radius','tuberosity','styloid','ulnar-notch','lister')
def _(b):
    return {
     'head':b.y-106,
     'neck':both(106-b.y,b.y-95),
     'tuberosity':both(b.egg(-13.5,85,-6,8,11,8),b.face((-.4,0,1),.05)),
     'styloid':b.egg(27,-111,24,8,11,9),
     'carpal':both(b.face((0,-1,0),.45),-100-b.y),
     'ulnar-notch':both(b.face((-1,0,0),.3),b.egg(-1,-104,21,5,7,9)),
     'lister':both(b.egg(15.5,-101,10,5,9,5),b.face((0,0,-1),0)),
    }
@paint('ulna','trochlear','radial-notch','styloid')
def _(b):
    return {
     'olecranon':both(b.y-103,-20-b.z),
     'coronoid':both(b.poly('zy',[(-19,103),(-24,99),(-15,91),(-10,88),(-4,92),(2,108),(-6,108)]),b.z+21),
     'trochlear':both(b.poly('zy',[(-3,107),(-9,97),(-24,95),(-32,104),(-29,119),(-18,121)]),any_(b.face((0,.4,.9),.5),both(b.face((0,1,0),.55),b.z+22))),
     'radial-notch':both(b.face((1,0,.1),.2),b.egg(-2,96,-12,8,5,8)),
     'tuberosity':both(b.egg(-8,82,-10,7,9,7),b.face((0,0,1),.2)),
     'head':both(-103-b.y,b.side((.55,0,.83),29)),
     'styloid':both(b.ball(14,-120.5,27,6.5),-115.5-b.y),
    }
@paint('hip bone','asis','psis','aiis','spine','acetabulum','symphysis')
def _(b):
    h=b.at('Right femur')+[-3,211,-1]
    return {
     'crest':b.track('zy',[(66,46),(56,62),(40,77),(24,92),(8,102),(-10,104),(-30,96),(-50,78),(-64,62)],7.5),
     'asis':b.ball(56,42,63,13),
     'aiis':b.egg(35,-9,39,12,13,11),
     'psis':b.ball(-34,48,-64,13),
     'acetabulum':both(b.toward(h,.45),b.ball(*h,34)),
     'spine':b.ball(-26,-36,-34,9),
     'tuber':both(b.poly('zy',[(-48,-52),(-30,-56),(-16,-72),(-6,-92),(-8,-112),(-48,-112)]),b.face((0,-.35,-1),.1)),
     'auricular':both(b.poly('zy',[(-2,38),(2,18),(-8,8),(-38,6),(-52,18),(-54,30),(-38,33),(-24,32),(-18,46),(-10,58)]),b.face((-1,0,-.55),.35)),
     'symphysis':both(b.face((-1,0,-.1),.35),-60-b.l),
    }
@paint('femur','fossa','lateral-epicondyle','medial-epicondyle','patellar','lesser','greater','head')
def _(b):
    h=(-3,211,-1);n=[.72,-.62,-.12]
    out=b.side(n,float(np.dot(h,n)/np.linalg.norm(n)))
    return {
     'head':both(b.ball(*h,27),13-out),
     'neck':both(out-13,b.track('ly',[(-3,211),(36,177)],17),32-out),
     'greater':both(b.poly('ly',[(29,214),(26,196),(28,182),(34,170),(45,162),(64,162),(64,214)]),any_(b.l-34,-b.z)),
     'lesser':b.egg(5,147,-18,12,14,12),
     'aspera':both(b.track('ly',[(17,105),(12,50),(7,0),(1,-50),(-3,-95)],3.2),b.face((0,0,-1),.3)),
     'patellar':both(b.poly('ly',[(11,-206),(-15,-199),(-44,-206),(-46,-224),(-15,-226),(11,-222)]),b.z-13),
     'medial-condyle':both(-28-b.l,any_(both(-214-b.y,14-b.z),both(-12-b.z,-196-b.y))),
     'lateral-condyle':both(b.l+11,any_(both(-213-b.y,14-b.z),both(-12-b.z,-195-b.y)),18.5-b.l),
     'fossa':both(b.poly('lz',[(-11,6),(-28,6),(-29,-32),(-10,-32)]),-204-b.y,b.toward((-19,-222,-14),.1)),
     'medial-epicondyle':b.egg(-59,-197,0,9,11,11),
     'lateral-epicondyle':b.egg(22,-201,-3,8,10,11),
    }
@paint('patella')
def _(b):
    joint=both(b.face((0,0,-1),.25),b.y+8)
    return {
     'base':both(b.y-12,b.z+4-(b.y-12)*.3),
     'apex':-9.5-b.y,
     'lateral-facet':both(joint,b.l+5),
     'medial-facet':both(joint,-5-b.l),
     'front':both(b.face((0,0,1),.3),12-b.y,b.y+9.5),
    }
@paint('tibia','tuberosity','gerdy','eminence','malleolus','fibular-notch')
def _(b):
    return {
     'medial-plateau':both(b.face((0,1,0),.6),b.y-174,-5-b.l),
     'lateral-plateau':both(b.face((0,1,0),.6),b.y-180,b.l-7),
     'eminence':both(b.egg(-1,187,-6,8,8,14),b.face((0,1,0),.1)),
     'tuberosity':b.egg(13,157,30,9,14,9),
     'gerdy':both(b.egg(29,173,17,9,9,9),b.face((.7,0,.7),.2)),
     'crest':both(b.track('ly',[(16,142),(16,60),(14,0),(9,-60),(5,-105)],3.5),b.face((0,0,1),.2)),
     'malleolus':both(b.poly('ly',[(-9,-181),(-10,-168),(-40,-162),(-40,-195),(-9,-195)]),-164-b.y),
     'talar':both(b.face((0,-1,0),.5),-168-b.y,b.l+13),
     'fibular-notch':both(b.poly('zy',[(-13,-173),(-7,-142),(4,-142),(9,-173)]),b.face((1,0,0),.45)),
    }
@paint('fibula','malleolar-facet','head-facet')
def _(b):
    return {
     'head':b.y-170,
     'head-facet':both(b.near('Right tibia',4),b.y-172),
     'neck':both(170-b.y,b.y-156),
     'malleolus':-158-b.y,
     'malleolar-facet':both(b.near('Right talus',4),-158-b.y,b.face((-1,0,0),.3)),
    }
@paint('scaphoid','tubercle','trapezial')
def _(b):
    return {
     'tubercle':both(b.ball(5,-4.5,6,6.5),(b.z-2.5)*2,4-b.y),
     'radial':both(b.near('Right radius',3.2),b.face((.3,1,-.2),.25)),
     'lunate':b.near('Right lunate',1.6),
     'capitate':b.near('Right capitate',1.8),
     'trapezial':any_(b.near('Right trapezium',2.4),b.near('Right trapezoid',2.4)),
    }
@paint('lunate','scaphoid')
def _(b):
    return {
     'radial':both(b.near('Right radius',9),b.face((0,1,0),.3)),
     'scaphoid':b.near('Right scaphoid',1.6),
     'capitate':b.near('Right capitate',1.8),
     'triquetral':b.near('Right triquetral',1.8),
    }
@paint('triquetral')
def _(b):
    return {
     'pisiform':b.near('Right pisiform',2),
     'lunate':b.near('Right lunate',1.8),
     'hamate':b.near('Right hamate',1.8),
    }
@paint('trapezium','tubercle','groove')
def _(b):
    return {
     'tubercle':b.ball(-5.5,6,5.5,4.5),
     'groove':b.rod((-5,0,5),(-5,-6,1),2.4),
     'saddle':b.near('Right first metacarpal bone',2.4),
     'scaphoid':b.near('Right scaphoid',1.8),
     'trapezoid':b.near('Right trapezoid',1.8),
    }
@paint('capitate','head')
def _(b):
    return {
     'head':b.y-4,
     'third':both(any_(b.near('Right third metacarpal bone',2)),-5-b.y),
     'hamate':b.near('Right hamate',1.6),
     'trapezoid':b.near('Right trapezoid',1.6),
    }
@paint('hamate','hook')
def _(b):
    return {
     'hook':b.z-1.8,
     'metacarpal':any_(b.near('Right fourth metacarpal bone',2.2),b.near('Right fifth metacarpal bone',2.2)),
     'capitate':b.near('Right capitate',1.6),
     'triquetral':b.near('Right triquetral',1.8),
    }
@paint('talus','lateral-facet','head')
def _(b):
    return {
     'trochlea':both(b.near('Right tibia',7),b.face((0,1,0),.35)),
     'lateral-facet':both(b.near('Right fibula',5),b.face((1,0,0),.3)),
     'neck':both(b.poly('zy',[(8,30),(16,30),(18,-20),(6,-20)]),b.y+7),
     'head':any_(b.near('Navicular bone of right foot',3.5),b.z-17),
     'subtalar':both(b.near('Right calcaneus',4),b.face((0,-1,0),.3),1-b.z),
     'posterior':both(-21-b.z,6-b.y),
    }
@paint('calcaneus','sustentaculum','cuboid','medial-process')
def _(b):
    return {
     'tuber':-19-b.z+(-b.y)*.15,
     'medial-process':b.egg(-15,-21,-9,10,6,9),
     'sustentaculum':b.egg(-12,17,17,8,8,11),
     'talar':both(b.near('Right talus',4),b.face((0,1,0),.2),9-b.z),
     'cuboid':b.near('Right cuboid bone',3),
    }
@paint('navicular bone of foot','tuberosity')
def _(b):
    return {
     'tuberosity':both(b.ball(-17,-6,-4,8),3-b.y),
     'talar':both(b.near('Right talus',3.5),b.face((0,0,-1),0)),
     'cuneiform':both(any_(*[b.near(f'Right {n} cuneiform bone',3) for n in('medial','intermediate','lateral')]),b.face((0,0,1),0)),
    }
@paint('first metatarsal bone','sesamoid','base')
def _(b):
    return {
     'base':any_(b.near('Right medial cuneiform bone',3),-24-b.z),
     'head':b.side((0,-.35,.94),18.5),
     'sesamoid':both(b.near('Sesamoid bone of right foot',5),b.face((0,-1,0),.2)),
    }
@paint('fifth metatarsal bone','joint','tuberosity')
def _(b):
    return {
     'tuberosity':both(-18-b.z,9-b.y),
     'joint':any_(b.near('Right cuboid bone',2.5),b.near('Right fourth metatarsal bone',2)),
     'jones':both(b.z+14,-4-b.z),
     'head':b.z-19,
    }
@paint('first metacarpal bone','saddle')
def _(b):
    d=(.62,-.7,-.35)
    return {
     'saddle':b.near('Right trapezium',2.8),
     'base':-13-b.side(d,0),
     'head':b.side(d,10),
    }
@paint('metacarpal bones','styloid','capitate')
def _(b):
    return {
     'styloid':b.ball(3,31,-13,5),
     'capitate':b.near('Right capitate',2.2),
     'base':b.y-20,
     'head':-17-b.y,
    }
@paint('atlas','dens','groove','upper','lower')
def _(b):
    b.fold()
    return {
     'anterior':both(b.z-13,15-b.l),
     'dens':both(b.face((0,0,-1),.3),5.5-b.l,b.z-12),
     'upper':both(b.near('Occipital bone',5),b.face((0,1,0),.3),b.poly('lz',[(5,18),(26,18),(26,-4),(5,-4)])),
     'lower':both(b.near('Axis',5.5),b.face((0,-1,0),.3),b.poly('lz',[(6,18),(25,18),(25,-4),(6,-4)])),
     'transverse':b.l-24.5,
     'groove':both(b.track('lz',[(13,-13),(21,-6)],5),b.face((0,1,0),.15),-2.5-b.z),
     'posterior':-3-b.z,
    }
@paint('axis','dens','upper','lower','spinous')
def _(b):
    b.fold()
    return {
     'dens':both(b.y-8.5,7-b.l),
     'upper':both(b.face((0,1,0),.4),b.l-6,b.z-1,b.y-2),
     'body':both(b.z-9,12-b.l),
     'transverse':both(b.l-17.5,b.poly('zy',[(1,3),(22,3),(22,-14),(4,-14)])),
     'lower':both(b.near('Third cervical vertebra',5),b.l-8,8-b.z),
     'lamina':both(b.poly('lz',[(3,-5),(12,2),(27,0),(27,-8),(14,-14),(3,-14)]),b.y+16),
     'spinous':both(-10-b.z,7-b.l),
    }
@paint('cervical vertebrae','uncus','upper','lower','spinous')
def _(b):
    b.fold()
    return {
     'body':both(b.z-12.5,12-b.l),
     'uncus':both(b.y-5,b.egg(11.5,9,17,3.2,7,8)),
     'transverse':both(b.l-12.5,b.z-12.5),
     'upper':both(b.near('Fourth cervical vertebra',4),b.l-9,14-b.z,b.y),
     'lower':both(b.near('Sixth cervical vertebra',4),b.l-9,12-b.z,1-b.y),
     'lamina':both(b.poly('lz',[(3,-1),(12,7),(20,8),(26,2),(14,-1),(3,-7)])),
     'spinous':both(-3-b.z,8-b.l),
    }
@paint('thoracic vertebrae','rib-tip','rib-body','upper','lower','spinous')
def _(b):
    b.fold();u,v=[any_(*[b.near(f'{s} {n} rib',3) for s in('Right','Left')]) for n in('sixth','seventh')]
    return {
     'body':b.z+.5,
     'rib-body':both(any_(u,v),b.z+4,b.l-8),
     'rib-tip':both(u,b.l-22),
     'transverse':both(b.l-16,-3-b.z,b.y-7),
     'upper':both(b.y-18,18-b.l,1-b.z,b.z+13,b.face((0,0,-1),0)),
     'lower':both(b.near('Seventh thoracic vertebra',4),1-b.y,b.l-5),
     'lamina':both(b.poly('lz',[(3,-5),(16,-1),(17,-14),(3,-22)]),b.y+4,18-b.y),
     'spinous':both(-12-b.z,7-b.l),
    }
@paint('lumbar vertebrae','spinous','upper','lower')
def _(b):
    b.fold()
    return {
     'body':b.z-5,
     'pedicle':both(5-b.z,b.z+4,b.l-8,21-b.l),
     'transverse':both(b.l-21,b.y),
     'upper':both(b.y-6.5,-1-b.z,b.l-7,22-b.l),
     'lower':both(-6-b.y,b.l-5,-9-b.z),
     'lamina':both(b.poly('lz',[(4,-10),(20,-4),(20,-22),(4,-22)]),7-b.y,b.y+7),
     'spinous':both(-13-b.z,6-b.l),
    }
@paint('sacrum','upper','auricular','foramina','promontory','hiatus')
def _(b):
    b.fold()
    holes=np.maximum.reduce([8-np.hypot(b.l-x,b.y-y) for x,y in((17,25),(15.5,4),(14.5,-15))])
    return {
     'base':both(b.face((0,1,.2),.5),b.y-42,24-b.l,b.z-14),
     'promontory':both(b.egg(0,42,42,26,8,8),b.face((0,-.1,1),0)),
     'ala':both(b.y-30,b.l-24,b.z-2),
     'auricular':both(any_(b.near('Right hip bone',4),b.near('Left hip bone',4)),b.face((1,0,0),.2),b.l-36),
     'foramina':both(holes,b.y+22),
     'upper':both(b.y-46,b.l-10,28-b.l,16-b.z,b.z+22),
     'crest':both(6-b.l,b.face((0,0,-1),-.2),46-b.y,b.y+12),
     'hiatus':both(b.poly('ly',[(-1,-10),(6,-12),(12,-30),(-1,-32)]),b.face((0,0,-1),-.2)),
    }
@paint('sternum','clavicular','costal','jugular','angle')
def _(b):
    b.fold();c=[b.near(p['name'],2.2) for p in A['parts'] if 'costal cartilage' in p['name'].lower()]
    return {
     'jugular':both(b.y-75.5,11-b.l),
     'clavicular':both(b.y-64,b.l-10.5,b.face((.75,.65,0),.15)),
     'manubrium':b.y-45,
     'angle':both(47-b.y,b.y-34),
     'body':both(34-b.y,b.y+60.5),
     'costal':both(any_(*c),b.l-9),
     'xiphoid':-60.5-b.y,
    }
@paint('first rib','tubercle','scalene')
def _(b):
    up=b.face((0,1,0),.15)
    return {
     'head':-20.5-b.l,
     'neck':both(-12-b.l,b.l+20.5),
     'tubercle':b.egg(-7,29,-29,6,6,7),
     'artery':both(up,b.track('lz',[(5,-10),(22,-6)],5)),
     'scalene':b.ball(8.5,0,1,4.5),
     'vein':both(up,b.track('lz',[(6,12),(26,12)],5.5)),
     'front':b.side((-.35,0,.94),22),
    }
@paint('true ribs','tubercle','angle')
def _(b):
    r=np.hypot(b.l+8,b.z);inner=-(b.N[:,0]*(b.l+8)+b.N[:,2]*b.z)/r
    return {
     'head':-49-b.l,
     'neck':both(b.l+49,-38-b.l,-40-b.z),
     'tubercle':b.ball(-33,49,-79,7.5),
     'angle':both(b.track('lz',[(4,-88),(20,-84)],8)),
     'groove':both((inner+.15)*18,b.face((0,-1,0),.05),b.track('lz',[(-20,-85),(0,-90),(20,-84),(38,-66),(50,-35),(55,0),(50,25)],12)),
     'front':b.z-80,
    }
@paint('occipital bone','protuberance','condyle','foramen','basilar')
def _(b):
    b.fold();rim=np.hypot(b.l/18,(b.z-18)/20)
    return {
     'squama':both(-4-b.z,b.y+44),
     'protuberance':both(b.egg(0,-28,-50,11,8,14),b.face((0,-.3,-1),0)),
     'foramen':both((1.28-rim)*18,b.y+54,40-b.z),
     'condyle':both(b.near('Atlas',5),b.face((0,-1,0),.1)),
     'basilar':b.z-38,
    }
@paint('temporal bone','meatus','styloid','fossa','zygomatic','mastoid')
def _(b):
    return {
     'squama':both(b.poly('zy',[(-22,14),(-10,2),(12,2),(30,-2),(50,6),(50,45),(-22,45)]),b.l-3),
     'zygomatic':both(b.poly('zy',[(9,3),(20,0),(30,-2),(60,-2),(60,-22),(28,-20),(9,-8)]),b.l-12),
     'mastoid':both(b.poly('zy',[(-46,-4),(-12,-4),(-7,-14),(-8,-32),(-46,-32)]),b.l+1),
     'meatus':both(b.poly('zy',[(-9,-3),(3,-3),(7,-8),(5,-19),(-6,-20),(-10,-10)]),b.l-7),
     'fossa':both(b.near('Mandible',5.5),b.face((0,-1,0),0)),
     'styloid':both(b.poly('zy',[(-7,-19),(3,-19),(12,-42),(-2,-42)]),-19-b.y,6-b.l),
     'petrous':both(4-b.l,13-b.y),
    }
@paint('frontal bone','glabella','zygomatic','margin')
def _(b):
    b.fold()
    return {
     'squama':both(b.y+27,b.face((0,.3,1),-.6)),
     'glabella':both(11-np.hypot(b.l,b.y+32),b.z-22),
     'margin':both(b.track('ly',[(9,-39),(18,-33),(28,-31),(38,-34),(46,-40)],4.5),b.z-2,b.face((0,0,1),.25)),
     'zygomatic':both(b.l-41,-31-b.y,b.z+8),
     'orbital':both(b.face((0,-1,0),.3),-24-b.y,b.l-11),
    }
@paint('maxilla','infraorbital','frontal','palatine','alveolar','zygomatic')
def _(b):
    return {
     'body':both(any_(b.face((.3,0,1),0),b.face((1,0,0),.2)),b.y+22,2-b.y,b.l+13),
     'frontal':both(b.y-2,b.z-4),
     'zygomatic':b.l-14,
     'alveolar':both(-21.5-b.y,b.l+12+np.clip(b.z-8,0,99)*.9),
     'palatine':both(-14-b.y,-3-b.l,b.poly('lz',[(-26,18),(-12,14),(-5,2),(-5,-18),(-26,-10)])),
     'orbital':both(b.face((0,1,0),.4),b.y+4,8-b.z,b.l+12),
     'infraorbital':b.ball(5,-6,8,6),
    }
@paint('sphenoid bone','oval','sella','lesser','pterygoid')
def _(b):
    b.fold()
    return {
     'body':10.5-b.l,
     'sella':both(9-b.l,-2-b.z,b.z+22.5,b.y-5),
     'greater':b.l-13,
     'lesser':both(b.y-12.5,b.poly('lz',[(-1,-3),(9,-10),(18,-9),(36,4),(36,14),(-1,14)]),b.poly('ly',[(-1,12),(8,14),(18,18),(26,21),(42,26),(42,34),(20,28),(-1,24)])),
     'pterygoid':both(b.poly('ly',[(8,2),(20,0),(24,-7),(34,-12),(34,-38),(8,-38)]),b.z+9.5),
     'oval':b.ball(24.5,-5,-16,6),
    }
@paint('mandible','mental-foramen','mandibular-foramen','mental','condyle','coronoid','angle','alveolar','ramus')
def _(b):
    b.fold()
    return {
     'condyle':b.side((0,.95,-.3),36),
     'coronoid':both(b.poly('zy',[(-9,20),(-6,15),(10,15),(10,36),(-9,36)])),
     'ramus':both(any_(1-b.z,both(12-b.z,b.y+9)),b.l-28),
     'angle':both(b.poly('zy',[(-42,2),(-26,-1),(-14,-12),(-16,-28),(-42,-24)]),b.l-28),
     'body':b.z-1,
     'alveolar':both(b.y+20.5-(b.z<20)*(20-b.z)*.28,b.z-6),
     'mental':both(b.poly('ly',[(-1,-26),(5,-29),(13,-36),(13,-46),(-1,-46)]),b.z-30,b.face((0,0,1),-.2)),
     'mental-foramen':b.ball(24,-27,27,4.5),
     'mandibular-foramen':both(b.ball(38,4,-18,6.5),b.face((-1,0,0),0)),
    }
# Longest edge (mm) of the painted copy of each bone: fine enough for a smooth border, small enough for a phone.
STEP={'humerus':3.5,'femur':4,'tibia':4,'hip bone':4,'radius':3,'ulna':3,'fibula':3,'clavicle':3,'patella':2,'talus':2.5,'calcaneus':2.5,'navicular bone of foot':2,
 'first metatarsal bone':2,'fifth metatarsal bone':2,'scaphoid':1.2,'lunate':1.2,'triquetral':1.2,'trapezium':1.2,'capitate':1.2,'hamate':1.2,'first metacarpal bone':1.5,'metacarpal bones':1.5,
 'atlas':2,'axis':2,'cervical vertebrae':2,'thoracic vertebrae':2.5,'lumbar vertebrae':2.5,'sacrum':3,'sternum':3,'first rib':2,'true ribs':2.5,
 'occipital bone':4,'frontal bone':4,'temporal bone':2.5,'maxilla':2,'sphenoid bone':2.5,'mandible':2.5}
# The parts of the model that are painted; in a group one bone stands for the others.
PAIRED={**{k:'{} '+k for k in ('clavicle','humerus','radius','ulna','hip bone','femur','patella','tibia','fibula','scaphoid','lunate','triquetral','trapezium','capitate','hamate','talus','calcaneus',
 'first metatarsal bone','fifth metatarsal bone','first metacarpal bone','first rib','temporal bone','maxilla')},'navicular bone of foot':'Navicular bone of {} foot','metacarpal bones':'{} third metacarpal bone','true ribs':'{} fifth rib'}
MIDDLE={'atlas':['Atlas'],'axis':['Axis'],'cervical vertebrae':['Fifth cervical vertebra'],'thoracic vertebrae':['Sixth thoracic vertebra'],'lumbar vertebrae':['Third lumbar vertebra'],'sacrum':['Sacrum'],
 'sternum':['Manubrium','Body of sternum','Xiphoid process'],'occipital bone':['Occipital bone'],'frontal bone':['Frontal bone'],'sphenoid bone':['Sphenoid bone'],'mandible':['Mandible']}
def parts(key,side):
    """Names of the painted parts on one side; `side` is ignored on the midline."""
    if key in MIDDLE:return MIDDLE[key]
    name=PAIRED[key].format(side.lower() if '{} foot' in PAIRED[key] else side.capitalize());return [name]
