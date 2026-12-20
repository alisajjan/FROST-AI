"""Extract ODbL map detail for the Pune–Lonavala corridor. Input Geofabrik western-zone OSM PBF; requires osmium."""
import json, sys, math, pathlib, osmium
root=pathlib.Path(__file__).resolve().parents[1]
bounds=(73.16,18.31,74.09,18.97)
x1,y1,x2,y2=bounds
def in_box(x,y):return x1<=x<=x2 and y1<=y<=y2
def simplify(p,tol):
    if len(p)<3:return p
    a,b=p[0],p[-1]
    x,y=a;dx,dy=b[0]-x,b[1]-y
    def dev(q):
        t=max(0,min(1,((q[0]-x)*dx+(q[1]-y)*dy)/(dx*dx+dy*dy or 1)))
        return (q[0]-x-t*dx)**2+(q[1]-y-t*dy)**2
    j=max(range(1,len(p)-1),key=lambda i:dev(p[i]))
    if dev(p[j])<=tol**2:return [a,b]
    return simplify(p[:j+1],tol)[:-1]+simplify(p[j:],tol)
classes={'motorway':'h','trunk':'h','primary':'p','secondary':'s','tertiary':'t','motorway_link':'s','trunk_link':'s'}
shapes={k:[] for k in 'hps twfrlu'.replace(' ','')}
places=[]
class Labels(osmium.SimpleHandler):
    def node(self,n):
        place=n.tags.get('place')
        if place not in ('city','town','suburb','village'):return
        x,y=n.location.lon,n.location.lat
        if not in_box(x,y):return
        name=n.tags.get('name:en') or n.tags.get('name')
        if name and len(name)<28:places.append([place,round(y,5),round(x,5),name])
class Roads(osmium.SimpleHandler):
    def way(self,w):
        tag=w.tags
        k=classes.get(tag.get('highway'))
        if not k:
            if tag.get('natural')=='water' or tag.get('waterway')=='riverbank':k='w'
            elif tag.get('natural') in ('wood','scrub') or tag.get('landuse')=='forest':k='f'
            elif tag.get('waterway')=='river':k='r'
            elif tag.get('railway')=='rail':k='l'
            elif tag.get('landuse') in ('residential','industrial'):k='u'
            else:return
        if len(w.nodes)<2:return
        first=w.nodes[0]
        if not first.location.valid() or not in_box(first.lon,first.lat):return
        points=[(round(n.lon*1e5)-7300000,round(n.lat*1e5)-1800000) for n in w.nodes if n.location.valid()]
        if len(points)<2:return
        if k in 'fwu':
            xs,ys=zip(*points)
            if (max(xs)-min(xs))*(max(ys)-min(ys))<3500:return
        out=simplify(points,8 if k in 'ufw' else 5)
        if len(out)>1:shapes[k].append(out)
# Pre-filter node tags in native code for the label pass.
path=sys.argv[1]
for n in osmium.FileProcessor(path,osmium.osm.NODE).with_filter(osmium.filter.KeyFilter("place")):
    Labels.node(None,n)
proc=osmium.FileProcessor(path).with_locations("sparse_mem_array").with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway','waterway','natural','landuse','railway'))
for w in proc:Roads.way(None,w)
out={'attribution':'© OpenStreetMap contributors, ODbL 1.0. Adapted via Geofabrik 2026-12-18','bounds':bounds,'features':shapes,'places':places}
print(len(places),{k:len(v) for k,v in shapes.items()})
assert len(places)>10 and len(shapes['h'])>10
(root/'src/assets/region.json').write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False),encoding='utf-8')
