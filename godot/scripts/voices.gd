extends RefCounted
## Short voiced bursts and shell rattles. Isolated RNG keeps the combat rolls unchanged.
const CALLS=[
	[81,390,890,.32,.49], [122,680,1300,.22,.74],
	[69,310,780,.37,.38], [90,520,1670,.28,.89],
	[750,1710,3800,.16,.18], [493,1280,2920,.20,.27],
	[155,590,1150,.31,.33], [310,685,1540,.28,.26],
	[387,1800,3670,.14,.53], [544,1460,3240,.17,.42],
	[185,940,2380,.22,.70], [280,1800,4090,.18,.88],
	[361,1380,2820,.15,.65], [202,1290,2750,.19,.72],
	[155,680,1970,.24,.68], [445,2100,3620,.32,.58],
	[299,668,1470,.78,.13]
]
var cache={}
const RATE=22050
func clip(id:int)->AudioStreamWAV:
	if cache.has(id):return cache[id]
	var r=RandomNumberGenerator.new()
	r.seed=48+id
	var p=CALLS[id]
	var count=roundi(p[3]*RATE)
	var buffer=PackedByteArray();buffer.resize(count*2)
	var phase=0.0
	var a1=0.0;var a2=0.0;var b1=0.0;var b2=0.0
	var f1=1.92*cos(TAU*p[1]/RATE)
	var f2=1.86*cos(TAU*p[2]/RATE)
	var samples=PackedFloat32Array()
	var peak=.001
	for n in count:
		var t=float(n)/RATE
		var x=float(n)/count
		var pitch=1.23-.63*x+.055*sin(92*t)
		if id==16:pitch=.72+.47*sin(PI*x)+.021*sin(35*t)
		if id in [4,5,7]:pitch+=.36*sin(PI*x*1.6)
		phase+=TAU*p[0]*pitch/RATE
		var breath=r.randf_range(-1,1)
		var pulse=sin(phase)+.36*sin(2*phase)+.19*sin(phase*3)
		var excitation=lerpf(pulse,breath,p[4])+.35*breath*exp(-40*t)
		if id in [0,2,3,6]:excitation*=.7+.3*sin(145*t+3*sin(27*t))
		if id>=8 and id<=15:excitation*=.22+.78*pow(absf(sin((76+id*4)*t)),4)
		var a=excitation+f1*a1-.9216*a2
		var b=excitation+f2*b1-.8649*b2
		a2=a1;a1=a;b2=b1;b1=b
		var env=minf(1,t*125)*pow(1-x,1.3)
		if id==16:env=sin(PI*x)
		var sample=env*(.064*a+.058*b+.45*excitation)
		samples.append(sample)
		peak=maxf(peak,absf(sample))
	for n in count:buffer.encode_s16(n*2,roundi(samples[n]*28500/peak))
	var stream=AudioStreamWAV.new()
	stream.mix_rate=RATE;stream.format=AudioStreamWAV.FORMAT_16_BITS;stream.data=buffer
	cache[id]=stream
	return stream
