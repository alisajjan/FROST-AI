"""Synthetic camera test patterns; not fog training data."""
def luminance_stats(values,width,height):
 if width<3 or height<3 or len(values)!=width*height:raise ValueError("Invalid image dimensions")
 if any(not isinstance(x,(int,float)) or not 0<=x<=255 for x in values):raise ValueError("Invalid pixels")
 n=len(values);avg=sum(values)/n
 contrast=(sum((v-avg)**2 for v in values)/n)**.5
 edges=0;total=0
 for y in range(1,height-1):
  for x in range(1,width-1):
   i=y*width+x
   edges+=abs(values[i+1]-values[i-1])+abs(values[i+width]-values[i-width])>45
   total+=1
 return {"contrast":contrast,"edge_density":edges/total}
