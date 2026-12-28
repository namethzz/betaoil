// The height field is in pixel units, with the origin at the upper left.
// Sample the scene after its draw call while the WebGL drawing buffer is valid.
const vertex = `#version 300 es
out vec2 uv;
void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=vec2(p.x,1.-p.y);
    gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D depthMap,mask,scene;
uniform float aspect;
in vec2 uv;
out vec4 color;

float z(vec2 p){return texture(depthMap,p).r;}
float spot(vec2 d){return exp(-dot(d,d));}
void main(){
    float a=texture(mask,uv).r;
    if(a<.001){color=vec4(0.);return;}
    vec2 px=1./vec2(textureSize(depthMap,0));
    float h=z(uv);
    vec2 dx=vec2(px.x,0),dy=vec2(0,px.y);
    vec2 slope=vec2((z(uv-dx)-z(uv+dx))*aspect,z(uv-dy)-z(uv+dy))*.5;
    vec3 n=normalize(vec3(slope,1.));
    vec3 ray=refract(vec3(0.,0.,-1.),n,1./1.47);
    vec2 offset=ray.xy*vec2(aspect,1.)*px*h*.56;
    vec2 sampleAt=uv+offset;
    vec4 cell=texture(scene,vec2(sampleAt.x,.25+.5*sampleAt.y));
    float thick=clamp(h*px.y*4.8,0.,1.);
    float rim=pow(1.-n.z,3.);
    vec3 reflection=reflect(vec3(0.,0.,-1.),n);
    vec2 r=reflection.xy;
    // Broad overhead softbox, small side window and warm wall bounce.
    float sky=spot((r-vec2(-.22,-.61))*vec2(1.55,3.5));
    float windowLight=spot((r-vec2(.48,-.36))*vec2(4.1,8.));
    float bounce=spot((r-vec2(.14,.66))*vec2(1.55,4.));
    float gleam=(.56*sky+.77*windowLight+.17*bounce)*smoothstep(-.4,.18,reflection.z);
    float light=clamp(gleam+.48*rim,0.,1.);
    float focus=spot(vec2((r.y-.32+.18*r.x)*3.,r.x*.9));
    vec3 oil=mix(vec3(.86,.49,.028),vec3(1.,.86,.12),
        clamp(.39+.32*n.y+.24*thick+.29*focus,0.,1.));
    // Refracted cells retain more contrast in the shallow film.
    float transmission=cell.a*(.59-.21*thick);
    vec3 transmitted=mix(oil,cell.rgb*vec3(1.23,1.,.53)+vec3(.32,.15,.01),transmission);
    vec3 lit=mix(transmitted,vec3(1.,.995,.88),light);
    float opacity=clamp(.44+.32*thick+.56*light+.39*cell.a+.18*rim,0.,1.);
    color=vec4(lit*a*opacity,a*opacity);
}`;

export function createOptics(){
    if(typeof window==='undefined'||!window.WebGL2RenderingContext) return null;
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false});
    if(!gl) return null;
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,src);
        gl.compileShader(shader);
        gl.attachShader(program,shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const scale=gl.getUniformLocation(program,'aspect');
    for(const [unit,name] of ['depthMap','mask','scene'].entries()){
        gl.activeTexture(gl.TEXTURE0+unit);
        gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
        const filter=unit===0?gl.NEAREST:gl.LINEAR;
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.uniform1i(gl.getUniformLocation(program,name),unit);
    }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    return (ctx,source,w,h,aspect,field,mask)=>{
        if(gl.isContextLost())return false;
        const resize=canvas.width!==w||canvas.height!==h;
        if(resize){
            canvas.width=w;canvas.height=h;
            gl.viewport(0,0,w,h);
        }
        gl.uniform1f(scale,aspect);
        gl.activeTexture(gl.TEXTURE0);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,w,h,0,gl.RED,gl.FLOAT,field);
        gl.activeTexture(gl.TEXTURE1);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,mask);
        gl.activeTexture(gl.TEXTURE2);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
        gl.drawArrays(gl.TRIANGLES,0,3);
        ctx.clearRect(0,0,w,h);
        ctx.drawImage(canvas,0,0);
        return true;
    };
}
