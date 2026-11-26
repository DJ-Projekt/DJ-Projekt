function setup() {
  createCanvas(innerWidth,innerHeight)
  h=0
  noFill()
  dots=[]
  objects=[]
  for(i=0;i<10;i++){
    objects.push(new circ(random(0,width),random(0,height),random(10,50)))
  } 
  range=1
  proj_rep=10
  colorMode(HSB)
}
function circ(x,y,rad){
  this.x=x
  this.y=y
  this.rad=rad
}
function project(){
  x=mouseX
  y=mouseY
  stroke(0,0,100)
  for(i=0;i<proj_rep;i++){
    v=createVector(0,1)
    v.setHeading(random(h-range,h+range))
    d=0.1
    while(true){
      v.setMag(d)
      flag=false
      for(let o of objects){
        if(dist(x+v.x,y+v.y,o.x,o.y)<o.rad){
          flag=true
        }
      }
      if(x+v.x<0 || x+v.x>width || y+v.y<0 || y+v.y>height){
        line(x,y,x+v.x,y+v.y)
        break
      }
      if(flag){
        if(d>1 && !(dots.includes([x+v.x,y+v.y]))){
          dots.push([x+v.x,y+v.y])
          line(x,y,x+v.x,y+v.y)
        }
        break
      }
      d+=1
    }
  }
}
function draw() {
  background(0)
  stroke(0,0,100)
  arc(mouseX,mouseY,50,50,h-range,h+range,PIE)
  for(let d of dots){
    stroke(constrain(dist(mouseX,mouseY,d[0],d[1])/3,0,255),100,100)
    point(d[0],d[1])
  }
  if(keyIsDown(32)){project()}
  if(keyIsDown(65)){h-=0.1}
  if(keyIsDown(68)){h+=0.1}
}
