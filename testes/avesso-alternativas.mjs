// Programas de outro jeito: soluções certas, escritas em estilos diferentes da oficial, que o corretor precisa aceitar,
// e atalhos (resposta fixa, defeito clássico, código vazio, laço sem fim, erro de sintaxe) que ele precisa recusar.
// Uso: node testes/avesso-alternativas.mjs [a05]
import { MISSOES } from '../conteudo/avesso/indice.js';
import { corrigirSketch, tr } from '../js/avesso/corretor.js';
const NET='#include <WiFi.h>\n#include <MQTT.h>\nWiFiClient net;\nMQTTClient mqtt(256);\n';
const B=[],R=[]; const b=(k,...c)=>c.forEach(x=>B.push([k,x])), r=(k,...c)=>c.forEach(x=>R.push([k,x]));
b('a03.e5',`#define PC 8
#define PD 7
float mede(){ pinMode(PD,OUTPUT); digitalWrite(PC,LOW); digitalWrite(PD,LOW); delay(300); pinMode(PD,INPUT); unsigned long t0=micros(); digitalWrite(PC,HIGH); int a; do{a=analogRead(A0);}while(a<647); return (micros()-t0)/1e6/10000.0*1e6; }
void setup(){Serial.begin(115200);pinMode(PC,OUTPUT);}
void loop(){ float c=mede(); Serial.println("C="+String(c,2)+"uF"); }`,
`void setup(){Serial.begin(115200);pinMode(8,OUTPUT);digitalWrite(8,LOW);}
void loop(){ digitalWrite(8,LOW); pinMode(7,OUTPUT); digitalWrite(7,LOW); while(analogRead(A0)>0){} delay(30); pinMode(7,INPUT);
 digitalWrite(8,HIGH); unsigned long t=micros(); for(;;){ if(analogRead(A0)>=647) break; } t=micros()-t;
 Serial.print("C="); Serial.print(t/10000.0,2); Serial.print("uF\\n"); }`);
r('a03.e5',`void setup(){Serial.begin(115200);} void loop(){Serial.println("C=4.70uF");delay(500);}`,
`void setup(){Serial.begin(115200);pinMode(8,OUTPUT);} void loop(){digitalWrite(8,LOW);delay(100);unsigned long t=millis();digitalWrite(8,HIGH);while(analogRead(A0)<647){}t=millis()-t;Serial.print("C=");Serial.print(t/10.0);Serial.println("uF");}`);
b('a04.e2',`long cargaUAh(int corrente, int minutos) { long c = corrente; long m = minutos; return c * m / 60L; }`,`long cargaUAh(int corrente, int minutos) { long total = 0; total += minutos; total *= corrente; return total / 60; }`,`long cargaUAh(int c, int m) { return (c / 60) * (long)m + (long)(c % 60) * m / 60; }`);
r('a04.e2',`long cargaUAh(int corrente, int minutos) { return (long)(corrente * minutos) / 60; }`,`long cargaUAh(int corrente, int minutos) { return corrente * (long)(minutos / 60); }`,`long cargaUAh(int corrente, int minutos) { float x = (float)corrente * minutos / 60; return x + 1; }`);
b('a04.e3',`int decimos(int leitura) { long x = leitura; x = x * 5000; long q = x / 1024; if (x % 1024 >= 512) q++; return q; }`,`int decimos(int leitura) { return (leitura * 625L + 64) / 128; }`,`int decimos(int leitura) { return ((unsigned long)leitura * 5000 + 512) >> 10; }`);
r('a04.e3',`int decimos(int leitura) { return map(leitura, 0, 1023, 0, 5000); }`,`int decimos(int leitura) { return leitura * 5000L / 1024; }`);
b('a04.e4',`unsigned long t0; int fase = 0;
void setup(){ pinMode(8,OUTPUT); t0=millis(); }
void loop(){ switch(fase){ case 0: if(millis()-t0>=10000UL){ digitalWrite(8,HIGH); t0=millis(); fase=1;} break; case 1: if(millis()-t0>=3000UL){ digitalWrite(8,LOW); t0=millis()-3000UL; fase=0;} break; } }`,
`void setup(){ pinMode(8,OUTPUT); delay(10000); }
void loop(){ digitalWrite(8,HIGH); delay(3000); digitalWrite(8,LOW); delay(7000); }`);
r('a04.e4',`unsigned long prox=0; void setup(){pinMode(8,OUTPUT);prox=millis()+10000;} void loop(){ if(millis()>=prox){digitalWrite(8,HIGH);delay(3000);digitalWrite(8,LOW);prox+=10000;} }`,
`void setup(){pinMode(8,OUTPUT);} void loop(){ digitalWrite(8, millis()%10000<3000); }`);
b('a04.e5',`void setup(){Serial.begin(9600);}
void loop(){ if(Serial.available()>=5){ if(Serial.peek()!=0xAA){Serial.read();return;} byte p[5]; for(int i=0;i<5;i++)p[i]=Serial.read(); if(byte(p[1]+p[2]+p[3])!=p[4])return; int t=word(p[1],p[2]); Serial.println("T="+String(t/10.0,1)+" U="+String(p[3])); } }`,
`enum E{ESPERA,ALTO,BAIXO,UMID,SOMA}; E e=ESPERA; byte a,b,u;
void setup(){Serial.begin(9600);}
void loop(){ while(Serial.available()){ byte x=Serial.read(); switch(e){ case ESPERA: if(x==0xAA)e=ALTO; break; case ALTO:a=x;e=BAIXO;break; case BAIXO:b=x;e=UMID;break; case UMID:u=x;e=SOMA;break; case SOMA: e=ESPERA; if(((a+b+u)&0xFF)==x){ int t=(int)((a<<8)|b); char s[24]; Serial.print("T="); if(t<0){Serial.print("-");t=-t;} Serial.print(t/10); Serial.print("."); Serial.print(t%10); Serial.print(" U="); Serial.println(u);} break; } } }`);
r('a04.e5',`void setup(){Serial.begin(9600);} void loop(){ if(Serial.available()>=5){ byte p[5]; Serial.readBytes(p,5); if(p[0]!=0xAA)return; Serial.println("T="+String((p[1]*256u+p[2])/10.0,1)+" U="+String(p[3])); } }`,`void setup(){Serial.begin(9600);} void loop(){Serial.println("T=23.4 U=61");delay(500);}`);
b('a05.e1',`bool led=false; byte hist=0xFF; unsigned long t=0; bool sol=true;
void setup(){pinMode(2,INPUT_PULLUP);pinMode(8,OUTPUT);}
void loop(){ if(millis()-t<3)return; t=millis(); hist=(hist<<1)|digitalRead(2); if(hist==0x00&&sol){sol=false;led=!led;digitalWrite(8,led?HIGH:LOW);} if(hist==0xFF)sol=true; }`,
`unsigned long solto=0; bool pronto=true;
void setup(){pinMode(2,INPUT_PULLUP);pinMode(8,OUTPUT);}
void loop(){ if(digitalRead(2)==HIGH){ if(millis()-solto>=25) pronto=true; } else { solto=millis(); if(pronto){pronto=false; digitalWrite(8,!digitalRead(8));} } }`);
r('a05.e1',`void setup(){pinMode(2,INPUT_PULLUP);pinMode(8,OUTPUT);} void loop(){ static int a=HIGH; int x=digitalRead(2); if(x==LOW&&a==HIGH)digitalWrite(8,!digitalRead(8)); a=x; }`,`void setup(){pinMode(2,INPUT_PULLUP);pinMode(8,OUTPUT);} void loop(){ digitalWrite(8,!digitalRead(2)); }`);
b('a05.e3',`int cont=0,total=0; bool ap=false; unsigned long t=0;
void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);}
void loop(){ if(millis()==t)return; t=millis(); if(!digitalRead(2)) cont=min(cont+1,30); else cont=max(cont-1,0); if(cont==30&&!ap){ap=true;Serial.println(++total);} if(cont==0)ap=false; }`);
r('a05.e3',`int t=0; void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);} void loop(){ if(digitalRead(2)==LOW){ delay(3); if(digitalRead(2)==LOW){ Serial.println(++t); while(digitalRead(2)==LOW){} delay(50);} } }`,`void setup(){Serial.begin(115200);for(int i=1;i<9;i++)Serial.println(i);} void loop(){}`);
b('a05.e4',`int est=HIGH,ult=HIGH; unsigned long m=0,d=0; bool foi=false;
void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);}
void loop(){ int x=digitalRead(2); unsigned long a=millis(); if(x!=ult){ult=x;m=a;} if(a-m>=20&&x!=est){est=x; if(x==LOW){d=a;foi=false;} else if(!foi)Serial.println("curto");} if(est==LOW&&!foi&&a-d>=800){foi=true;Serial.println("longo");} }`);
r('a05.e4',`void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);} void loop(){ if(digitalRead(2)==HIGH)return; unsigned long t=millis(); delay(25); while(digitalRead(2)==LOW){} delay(25); Serial.println(millis()-t>800?"longo":"curto"); }`);
r('a05.e3',`void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);}
int total=0;
bool firme(int v){ unsigned long t=millis(); while(millis()-t<20){ if(digitalRead(2)!=v) return false; } return true; }
void loop(){ while(!firme(LOW)){} total++; Serial.println(total); while(!firme(HIGH)){} }`);
r('a05.e4',`void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);}
void loop(){ if(digitalRead(2)==HIGH)return; unsigned long t=millis(); delay(25); if(digitalRead(2)==HIGH)return; while(digitalRead(2)==LOW&&millis()-t<800){} if(digitalRead(2)==LOW){Serial.println("longo"); while(digitalRead(2)==LOW){} } else Serial.println("curto"); delay(25); }`);
b('a05.e5',`const int P[]={2,3}; int est[2]={1,1},ult[2]={1,1},cl[2]={0,0}; unsigned long m[2]={0,0},d[2]={0,0}; bool foi[2]={false,false};
void diz(int i,String g){Serial.println(String(i+1)+":"+g);}
void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);pinMode(3,INPUT_PULLUP);}
void loop(){ for(int i=0;i<2;i++){ int x=digitalRead(P[i]); unsigned long a=millis(); if(x!=ult[i]){ult[i]=x;m[i]=a;}
 if(x!=est[i]&&a-m[i]>20){est[i]=x; d[i]=a; if(x==LOW)foi[i]=false; else if(!foi[i]){ if(++cl[i]==2){diz(i,"duplo");cl[i]=0;} } }
 if(est[i]==LOW&&!foi[i]&&a-d[i]>=800){foi[i]=true;cl[i]=0;diz(i,"longo");}
 if(est[i]==HIGH&&cl[i]==1&&a-d[i]>300){cl[i]=0;diz(i,"simples");} } }`);
r('a05.e5',`void setup(){Serial.begin(115200);} void loop(){Serial.println("1:simples");delay(900);Serial.println("1:duplo");delay(900);}`);
const P6='void L(int v,int a,int g,int pv,int pg){digitalWrite(12,v);digitalWrite(11,a);digitalWrite(10,g);digitalWrite(9,pv);digitalWrite(8,pg);}\n';
b('a06.e2',P6+`const int T[5][5]={{0,0,1,1,0},{0,1,0,1,0},{1,0,0,1,0},{1,0,0,0,1},{1,0,0,1,0}}; const unsigned int D[]={5000,3000,1000,7000,1000}; int e=0; unsigned long t;
void aplica(){L(T[e][0],T[e][1],T[e][2],T[e][3],T[e][4]);}
void setup(){for(int p=8;p<=12;p++)pinMode(p,OUTPUT);aplica();t=millis();}
void loop(){ if(millis()-t>=D[e]){t+=D[e];e=(e+1)%5;aplica();} }`,
P6+`void setup(){for(int p=8;p<13;p++)pinMode(p,OUTPUT);}
void loop(){ unsigned long x=millis()%17000; if(x<5000)L(0,0,1,1,0); else if(x<8000)L(0,1,0,1,0); else if(x<9000)L(1,0,0,1,0); else if(x<16000)L(1,0,0,0,1); else L(1,0,0,1,0); }`);
r('a06.e2',P6+`void setup(){for(int p=8;p<13;p++)pinMode(p,OUTPUT);} void loop(){L(0,0,1,1,0);delay(5000);L(0,1,0,1,0);delay(3000);L(1,0,0,1,0);delay(1000);L(1,0,0,0,1);delay(7000);L(1,0,0,1,0);delay(1000);}`,P6+`void setup(){for(int p=8;p<13;p++)pinMode(p,OUTPUT);} void loop(){ unsigned long x=millis()%15000; if(x<5000)L(0,0,1,1,0); else if(x<8000)L(0,1,0,1,0); else L(1,0,0,0,1);}`);
const s6=(ped)=>P6+`volatile bool ped=false; int e=0; unsigned long t; void pede(){ped=true;}
void vai(int n){e=n;t=millis(); if(e==0)L(0,0,1,1,0); if(e==1)L(0,1,0,1,0); if(e==2||e==4)L(1,0,0,1,0); if(e==3)L(1,0,0,0,1); if(e==4)ped=false;}
void setup(){for(int p=8;p<13;p++)pinMode(p,OUTPUT);pinMode(2,INPUT_PULLUP);attachInterrupt(digitalPinToInterrupt(2),pede,FALLING);vai(0);}
void loop(){ unsigned long x=millis()-t; if(e==0&&ped&&x>=5000)vai(1); else if(e==1&&x>=3000)vai(2); else if(e==2&&x>=1000)vai(3); else if(e==3){ ${ped} if(x>=7000)vai(4);} else if(e==4&&x>=1000)vai(0); }`;
b('a06.e3',s6(''),s6('').replace('attachInterrupt(digitalPinToInterrupt(2),pede,FALLING);','').replace('void loop(){','void loop(){ if(!digitalRead(2)&&e<3)ped=true;')); b('a06.e4',s6('if(x>=6500)digitalWrite(8,HIGH); else if(x>=6000)digitalWrite(8,LOW); else if(x>=5500)digitalWrite(8,HIGH); else if(x>=5000)digitalWrite(8,HIGH); else if(x>=4500)digitalWrite(8,LOW);').replace('else if(x>=5500)digitalWrite(8,HIGH); else if(x>=5000)digitalWrite(8,HIGH);','else if(x>=5500)digitalWrite(8,LOW); else if(x>=5000)digitalWrite(8,HIGH);').replace('if(x>=6500)digitalWrite(8,HIGH); else if(x>=6000)digitalWrite(8,LOW);','if(x>=6500)digitalWrite(8,LOW); else if(x>=6000)digitalWrite(8,HIGH);'));
r('a06.e3',s6('').replace('e==0&&ped&&x>=5000','e==0&&ped'),s6('').replace('if(e==4)ped=false;','if(e==1)ped=false;'));r('a06.e4',s6(''));
b('a07.e2',`unsigned int v[64]; byte i=0; unsigned long t=0,p=0; void setup(){Serial.begin(115200); for(int k=0;k<64;k++)v[k]=analogRead(A0);} void loop(){ if(millis()-t>=10){t=millis(); v[i]=analogRead(A0); i=(i+1)&63;} if(millis()-p>=250){p=millis(); unsigned long s=0; for(byte k=0;k<64;k++)s+=v[k]; Serial.println("m="+String(s/64));} }`);
r('a07.e2',`void setup(){Serial.begin(115200);} void loop(){ delay(250); Serial.print("m="); Serial.println(analogRead(A0)); }`);
b('a07.e3',`int mediana5(int v[]) { for (int i = 0; i < 5; i++) { int menor = 0, igual = 0; for (int j = 0; j < 5; j++) { if (v[j] < v[i]) menor++; else if (v[j] == v[i]) igual++; } if (menor <= 2 && menor + igual > 2) return v[i]; } return v[0]; }`,`int mediana5(int v[]) { int c[5]; memcpy(c, v, sizeof(c)); for(int i=1;i<5;i++){int x=c[i],j=i-1; while(j>=0&&c[j]>x){c[j+1]=c[j];j--;} c[j+1]=x;} return c[2]; }`);
r('a07.e3',`int mediana5(int v[]) { return v[2]; }`,`int mediana5(int v[]) { long s=0; for(int i=0;i<5;i++)s+=v[i]; return s/5; }`);
b('a07.e4',`void setup(){pinMode(7,OUTPUT);} void loop(){ float u=(800-analogRead(A0))*100.0/400; if(u<35)digitalWrite(7,HIGH); else if(u>45)digitalWrite(7,LOW); delay(50);}`,`void setup(){pinMode(7,OUTPUT);} bool on=false; void loop(){ int l=analogRead(A0); if(on){ if(l<620)on=false; } else if(l>660)on=true; digitalWrite(7,on?HIGH:LOW); }`);
r('a07.e4',`void setup(){pinMode(7,OUTPUT);} void loop(){ float u=(800-analogRead(A0))/4.0; digitalWrite(7,u<40); }`);
b('a07.e5',`enum {PARADA,REGA,DESCANSO,RUIM}; int e=PARADA; int a=0,b=0,c=0; unsigned long t=0,te=0,ok=0;
int med(int x,int y,int z){ return max(min(x,y),min(max(x,y),z)); }
void vai(int n){e=n;te=millis();digitalWrite(7,n==REGA);}
void setup(){Serial.begin(115200);pinMode(7,OUTPUT);a=b=c=analogRead(A0);}
void loop(){ if(millis()-t<200)return; t=millis(); a=b;b=c;c=analogRead(A0); int l=med(a,b,c); bool bom=l>=200&&l<=900; if(bom)ok=t;
 if(e!=RUIM&&t-ok>1000){vai(RUIM);Serial.println("falha");return;} if(!bom)return; if(e==RUIM){Serial.println("ok");vai(PARADA);}
 int u=(800-l)/4; if(e==PARADA&&u<35)vai(REGA); else if(e==REGA){ if(u>45)vai(PARADA); else if(t-te>=29000)vai(DESCANSO);} else if(e==DESCANSO&&t-te>=30000)vai(PARADA); }`);
r('a07.e5',`void setup(){Serial.begin(115200);pinMode(7,OUTPUT);} void loop(){int u=(800-analogRead(A0))/4; if(u<35)digitalWrite(7,HIGH); if(u>45)digitalWrite(7,LOW);}`);
b('a08.e1',`float distancia(unsigned long us, float temp) { if (!us) return -1.0; return (us / 2.0) * (331.3 + 0.606 * temp) * 0.0001; }`,`float distancia(unsigned long us, float temp) { float v = 331.4 * sqrt(1 + temp / 273.15); return us > 0 ? us / 1000000.0 * v * 100 / 2 : -1; }`);
r('a08.e1',`float distancia(unsigned long us, float temp) { if (us == 0) return -1; return us * 0.0343 / 2; }`,`float distancia(unsigned long us, float temp) { return us * (331.3 + 0.606*temp) / 20000; }`);
b('a08.e3',`void setup(){Serial.begin(115200);pinMode(9,OUTPUT);pinMode(10,INPUT);}
void loop(){ static unsigned long t=0; if(millis()-t<100)return; t=millis(); digitalWrite(9,LOW);delayMicroseconds(2);digitalWrite(9,HIGH);delayMicroseconds(10);digitalWrite(9,LOW); long us=pulseIn(10,HIGH,24000UL); if(us==0){Serial.println("d=--");return;} Serial.print("d=");Serial.println(us/58); }`,
`int est=0; unsigned long t=0,ini=0; void setup(){Serial.begin(115200);pinMode(9,OUTPUT);pinMode(10,INPUT);}
void loop(){ unsigned long a=micros(); if(est==0&&a-t>=100000UL){t=a;digitalWrite(9,HIGH);delayMicroseconds(10);digitalWrite(9,LOW);est=1;} else if(est==1){ if(digitalRead(10)){ini=micros();est=2;} else if(a-t>30000UL){Serial.println("d=--");est=0;} } else if(est==2){ if(!digitalRead(10)){ unsigned long d=micros()-ini; Serial.print("d="); if(d>25000UL)Serial.println("--"); else Serial.println((int)(d*0.01715+0.5)); est=0;} } }`);
r('a08.e3',`void setup(){Serial.begin(115200);pinMode(9,OUTPUT);pinMode(10,INPUT);} void loop(){ digitalWrite(9,HIGH);delayMicroseconds(10);digitalWrite(9,LOW); long us=pulseIn(10,HIGH); Serial.print("d=");Serial.println(us/58);delay(100);}`);
b('a08.e4',`int d=400,f=0; unsigned long t=0,tb=0; bool som=false;
void setup(){pinMode(9,OUTPUT);pinMode(10,INPUT);pinMode(8,OUTPUT);}
void loop(){ if(millis()-t>=60){t=millis();digitalWrite(9,HIGH);delayMicroseconds(10);digitalWrite(9,LOW);long u=pulseIn(10,HIGH,8000);if(u){d=u/58;f=0;}else if(++f>=5)d=400;}
 if(d<30)som=true; else if(d>100)som=false; else { unsigned long x=millis()-tb; if(x>=400){tb=millis();som=true;} else som=x<100; } digitalWrite(8,som); }`);
r('a08.e4',`void setup(){pinMode(9,OUTPUT);pinMode(10,INPUT);pinMode(8,OUTPUT);} void loop(){digitalWrite(9,HIGH);delayMicroseconds(10);digitalWrite(9,LOW);long d=pulseIn(10,HIGH,25000)/58; if(d<30)digitalWrite(8,HIGH); else if(d<=100){digitalWrite(8,HIGH);delay(100);digitalWrite(8,LOW);delay(300);} else digitalWrite(8,LOW);}`);
b('a08.e5',`void setup(){Serial.begin(115200);pinMode(9,OUTPUT);pinMode(10,INPUT);}
float um(){digitalWrite(9,LOW);delayMicroseconds(2);digitalWrite(9,HIGH);delayMicroseconds(10);digitalWrite(9,LOW);return pulseIn(10,HIGH,20000);}
void loop(){ float v[7]; int n=0; for(int i=0;i<7;i++){float x=um(); if(x>0)v[n++]=x; delay(65);} if(n<4)Serial.println("nivel=?"); else { for(int i=0;i<n-1;i++)for(int j=i+1;j<n;j++)if(v[j]<v[i]){float z=v[i];v[i]=v[j];v[j]=z;} float c=analogRead(A0)*0.48828; float cm=v[n/2]/2e6*(331.3+0.606*c)*100; int p=constrain(map(round(cm*10),1700,200,0,100),0,100); Serial.print("nivel=");Serial.print(p);Serial.println("%"); } delay(1450); }`);
r('a08.e5',`void setup(){Serial.begin(115200);pinMode(9,OUTPUT);pinMode(10,INPUT);} void loop(){digitalWrite(9,HIGH);delayMicroseconds(10);digitalWrite(9,LOW);long u=pulseIn(10,HIGH,25000);if(!u)Serial.println("nivel=?");else{Serial.print("nivel=");Serial.print(constrain((int)((170-u*0.01715)/1.5),0,100));Serial.println("%");}delay(1950);}`);
b('a09.e2',`#include <Wire.h>
void setup(){Serial.begin(115200);Wire.begin();byte n=0;for(byte a=1;a<127;++a){Wire.beginTransmission(a);byte e=Wire.endTransmission();if(e)continue;Serial.print("0x");if(a<16)Serial.print("0");Serial.println(a,HEX);n++;}Serial.println("total="+String(n));} void loop(){}`);
r('a09.e2',`void setup(){Serial.begin(115200);Serial.println("0x48");Serial.println("0x49");Serial.println("total=2");} void loop(){}`);
b('a09.e4',`float graus(byte alto, byte baixo) { int x = alto * 16 + (baixo >> 4); if (x > 2047) x -= 4096; return x / 16.0; }`,`float graus(byte alto, byte baixo) { return (int8_t)alto + (baixo >> 4) * 0.0625; }`);
r('a09.e4',`float graus(byte alto, byte baixo) { return alto + (baixo >> 4) * 0.0625; }`,`float graus(byte alto, byte baixo) { return -25; }`);
b('a09.e5',`#include <Wire.h>
int q=0; float ler(int e){ Wire.beginTransmission(e);Wire.write(0x00);if(Wire.endTransmission())return NAN; Wire.requestFrom(e,2); if(Wire.available()<2)return NAN; int h=Wire.read(); int l=Wire.read(); int16_t r=(h<<8|l); return r/256.0; }
String f(float x){ return isnan(x)?String("--"):String(x,1); }
void setup(){Serial.begin(115200);Wire.begin();pinMode(2,OUTPUT);}
void loop(){ float a=ler(0x48),b=ler(0x49); Serial.println("dentro="+f(a)+" fora="+f(b)); if(isnan(a)){digitalWrite(2,HIGH);q=0;} else { q=a>-10?q+1:0; digitalWrite(2,q>=3?HIGH:LOW);} delay(995); }`);
r('a09.e5',`#include <Wire.h>
float ler(int e){ Wire.requestFrom(e,2); int h=Wire.read(); int l=Wire.read(); return (h<<8|l)/256.0; } void setup(){Serial.begin(115200);Wire.begin();pinMode(2,OUTPUT);} void loop(){ float a=ler(0x48),b=ler(0x49); Serial.println("dentro="+String(a,1)+" fora="+String(b,1)); digitalWrite(2,a>-10); delay(995);}`);
const ENV='void envia() {\n  digitalWrite(13, HIGH);\n  delay(900);\n  digitalWrite(13, LOW);\n}\n';
b('a10.e1',`volatile unsigned int n=0; volatile unsigned long u=0; ${ENV} void isr(){ if(millis()-u>=70){n++;} u=millis(); }
void setup(){Serial.begin(115200);pinMode(13,OUTPUT);pinMode(2,INPUT_PULLUP);attachInterrupt(0,isr,FALLING);} void loop(){envia(); cli(); float mm=n*0.25; sei(); Serial.println("mm="+String(mm,2)); delay(50);}`);
r('a10.e1',`volatile int n=0; ${ENV} void isr(){n++;} void setup(){Serial.begin(115200);pinMode(13,OUTPUT);pinMode(2,INPUT_PULLUP);attachInterrupt(0,isr,FALLING);} void loop(){envia();Serial.print("mm=");Serial.println(n*0.25);}`);
b('a10.e2',`volatile unsigned int p=0; unsigned long tot=0,t=0; void c(){p++;} void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);attachInterrupt(digitalPinToInterrupt(2),c,FALLING);} void loop(){ if(millis()-t<100)return; t+=100; noInterrupts(); unsigned int x=p; p=0; interrupts(); tot+=x; Serial.println("n="+String(tot)); }`,
`volatile unsigned int p=0; unsigned long t=0; void c(){p++;} void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);attachInterrupt(digitalPinToInterrupt(2),c,FALLING);} void loop(){ if(millis()-t<100)return; t+=100; unsigned int a,b; do{a=p;b=p;}while(a!=b); Serial.print("n=");Serial.println(a); }`);
r('a10.e2',`volatile unsigned int p=0; unsigned long t=0; void c(){p++;} void setup(){Serial.begin(115200);pinMode(2,INPUT_PULLUP);attachInterrupt(digitalPinToInterrupt(2),c,FALLING);} void loop(){ if(millis()-t<100)return; t+=100; Serial.print("n=");Serial.println(p); }`);
b('a11.e2',`unsigned long t=0; void setup(){pinMode(5,OUTPUT);} void loop(){ if(millis()-t<1000)return; t=millis(); float T=analogRead(A0)*5.0/1023*100; int p=25.5*(50-T); analogWrite(5,constrain(p,0,255)); }`);
r('a11.e2',`void setup(){pinMode(5,OUTPUT);} void loop(){ analogWrite(5, analogRead(A0)*500.0/1024<50?255:0); delay(1000);}`,`void setup(){pinMode(5,OUTPUT);} void loop(){ analogWrite(5, 110); delay(1000);}`);
b('a11.e3',`float I=0; void setup(){pinMode(5,OUTPUT);} void loop(){ float e=50-analogRead(A0)*0.48828; if(abs(e)<6) I+=0.004*e; else I=0; I=constrain(I,0,1); float u=0.12*e+I; analogWrite(5,constrain(u,0.0,1.0)*255); delay(1000);}`,
`float I=0; unsigned long t=0; void setup(){pinMode(5,OUTPUT);} void loop(){ if(millis()-t<500)return; t+=500; float e=50-analogRead(A0)*500.0/1024; float p=0.1*e; I=constrain(I+0.0025*e,0.0,constrain(1-p,0.0,1.0)); analogWrite(5,(int)(255*constrain(p+I,0.0,1.0))); }`);
r('a11.e3',`float I=0; void setup(){pinMode(5,OUTPUT);} void loop(){ float e=50-analogRead(A0)*500.0/1024; I+=0.005*e; analogWrite(5,constrain(0.1*e+I,0.0,1.0)*255); delay(1000);}`);
b('a11.e5',`float alvo=50,I=0; bool f=false; unsigned long t=0; void setup(){Serial.begin(115200);pinMode(5,OUTPUT);}
void loop(){ if(Serial.available()){ String s=Serial.readStringUntil('\\n'); s.trim(); if(s[0]=='A'){ int n=s.substring(1).toInt(); if(n>=25&&n<=70)alvo=n; } }
 if(millis()-t<1000)return; t=millis(); float T=analogRead(A0)*500.0/1024; if(T>120||T<2){ analogWrite(5,0); if(!f)Serial.println("falha"); f=true; I=0; return; } f=false; float e=alvo-T; float p=0.1*e; I=constrain(I+0.005*e,0.0,constrain(1-p,0.0,1.0)); analogWrite(5,(int)(255*constrain(p+I,0.0,1.0))); }`);
r('a11.e5',`void setup(){Serial.begin(115200);pinMode(5,OUTPUT);} void loop(){float e=50-analogRead(A0)*500.0/1024;analogWrite(5,constrain(0.1*e+0.45,0.0,1.0)*255);delay(1000);}`);
b('a12.e2',`#include <EEPROM.h>
int lim=35; void mostra(){Serial.println("limite="+String(lim));}
void setup(){Serial.begin(9600); byte a=EEPROM.read(0),b=EEPROM.read(1),c=EEPROM.read(2); if(b==(byte)(a^0x5A)&&c==0xC3&&a>=10&&a<=90)lim=a; mostra();}
void loop(){ if(!Serial.available())return; String s=Serial.readStringUntil('\\n'); if(s.charAt(0)!='L')return; int n=s.substring(1).toInt(); if(n<10||n>90)return; if(n!=lim){lim=n;EEPROM.update(0,n);EEPROM.update(1,n^0x5A);EEPROM.update(2,0xC3);} mostra(); }`);
r('a12.e2',`#include <EEPROM.h>
int lim; void setup(){Serial.begin(9600);lim=EEPROM.read(0);if(lim>90||lim<10)lim=35;Serial.println("limite="+String(lim));} void loop(){if(Serial.available()){String s=Serial.readStringUntil('\\n');int n=s.substring(1).toInt();if(n>=10&&n<=90){lim=n;EEPROM.write(0,n);Serial.println("limite="+String(lim));}}}`);
b('a12.e3',`byte crc8(const byte dado[], int n) { byte c = 0; int k = 0; while (n--) { c ^= dado[k++]; for (byte i = 0; i < 8; i++) c = c & 0x80 ? c << 1 ^ 7 : c << 1; } return c; }`,`byte crc8(byte dado[], int n) { int c = 0; for (int i = 0; i < n; i++) { c = c ^ dado[i]; for (int k = 8; k > 0; k--) { c = c << 1; if (c & 0x100) c = c ^ 0x107; } } return c; }`);
r('a12.e3',`byte crc8(const byte dado[], int n) { byte s = 0; for (int i = 0; i < n; i++) s += dado[i]; return s; }`,`byte crc8(const byte dado[], int n) { return 0xF4; }`);
b('a12.e4',`#include <EEPROM.h>
unsigned long n=0; int pos=0; void setup(){Serial.begin(115200); for(int i=0;i<16;i++){unsigned long x; EEPROM.get(i*6,x); if(x!=0xFFFFFFFFUL&&x>=n){n=x;pos=(i+1)%16;}}}
void loop(){ int v=analogRead(A0); n++; EEPROM.put(pos*6,n); EEPROM.put(pos*6+4,v); pos=(pos+1)%16; Serial.println("n="+String(n)); delay(1000-0); }`);
r('a12.e4',`#include <EEPROM.h>
unsigned int n=0; void setup(){Serial.begin(115200);EEPROM.get(0,n);if(n==65535)n=0;} void loop(){delay(1000);n++;EEPROM.put(0,n);EEPROM.put(2+(n%16)*2,analogRead(A0));Serial.print("n=");Serial.println(n);}`);
const M12=`volatile unsigned int pulsos = 0;\nvoid pulsou() {\n  pulsos++;\n}\n`;
b('a12.e5',`#include <EEPROM.h>
${M12}
struct Reg { unsigned long tot; unsigned long inv; };
unsigned long total=0,salvo=0,t=0; int lado=0;
void setup(){ Serial.begin(115200); pinMode(2,INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2),pulsou,FALLING);
 for(int i=0;i<2;i++){ Reg r; EEPROM.get(i*8,r); if(r.inv==(~r.tot^0x5A5A1234UL)&&r.tot>=total){total=r.tot;lado=1-i;} } salvo=total; Serial.print("total=");Serial.println(total); }
void loop(){ noInterrupts(); total+=pulsos; pulsos=0; interrupts(); if(millis()-t>=10000UL){ t=millis(); if(total!=salvo){ Reg r; r.tot=total; r.inv=~total^0x5A5A1234UL; EEPROM.put(lado*8,r); lado=1-lado; salvo=total; } } }`);
b('a13.e1',NET+`bool antes=false; unsigned long t=0; void setup(){ mqtt.begin("broker.exemplo.com",net); mqtt.setWill("estufa/7/estado","offline",true,0); WiFi.begin("estufa","senha-da-rede"); while(WiFi.status()!=WL_CONNECTED)delay(100); }
void loop(){ mqtt.loop(); if(!mqtt.connected()&&WiFi.status()==WL_CONNECTED&&millis()-t>1000){ t=millis(); if(mqtt.connect("estufa-7")) mqtt.publish("estufa/7/estado","online",true,0);} }`);
r('a13.e1',NET+`void setup(){WiFi.begin("estufa","senha-da-rede");mqtt.begin("broker.exemplo.com",net);while(!mqtt.connect("estufa-7"))delay(500);mqtt.publish("estufa/7/estado","online",true,1);} void loop(){mqtt.loop();delay(10);}`);
b('a13.e2',NET+`unsigned long prox=0,esp=1000; void setup(){WiFi.begin("estufa","senha-da-rede");mqtt.begin("broker.exemplo.com",net);} void loop(){ mqtt.loop(); if(WiFi.status()!=WL_CONNECTED||mqtt.connected())return; if((long)(millis()-prox)<0)return; if(mqtt.connect("estufa-7"))esp=1000; else { prox=millis()+esp+random(esp/10); esp*=2; if(esp>60000)esp=60000; } }`);
r('a13.e2',NET+`void setup(){WiFi.begin("estufa","senha-da-rede");mqtt.begin("broker.exemplo.com",net);} int e=1; void loop(){ mqtt.loop(); if(!mqtt.connected()){ if(!mqtt.connect("estufa-7")){delay(e*1000);e=min(e*2,60);} else e=1; } }`);
b('a13.e3',NET+`int f[50]; int q=0,n=0; unsigned long t=0,tc=0; void setup(){WiFi.begin("estufa","senha-da-rede");mqtt.begin("broker.exemplo.com",net);}
void tira(){ for(int i=1;i<q;i++)f[i-1]=f[i]; q--; }
void loop(){ mqtt.loop(); if(!mqtt.connected()&&WiFi.status()==WL_CONNECTED&&millis()-tc>3000){mqtt.connect("estufa-7");tc=millis();}
 while(millis()-t>=2000){t+=2000; if(q==50)tira(); f[q++]=++n;} while(q>0&&mqtt.connected()){ if(!mqtt.publish("estufa/7/leitura",String(f[0]),false,1))break; tira(); } }`,
NET+`int prox=1,n=0; unsigned long t=0,tc=0; void setup(){WiFi.begin("estufa","senha-da-rede");mqtt.begin("broker.exemplo.com",net);}
void loop(){ mqtt.loop(); if(!mqtt.connected()&&WiFi.status()==WL_CONNECTED&&millis()-tc>2000){mqtt.connect("estufa-7");tc=millis();} if(millis()-t>=2000){t+=2000;n++; if(n-prox>=50)prox=n-49;} if(prox<=n&&mqtt.connected()){ char s[8]; snprintf(s,sizeof(s),"%d",prox); if(mqtt.publish("estufa/7/leitura",s,false,1))prox++; } }`);
r('a13.e3',NET+`int n=0; unsigned long t=0; void setup(){WiFi.begin("estufa","senha-da-rede");mqtt.begin("broker.exemplo.com",net);} void loop(){ mqtt.loop(); if(!mqtt.connected()){mqtt.connect("estufa-7");delay(500);} if(millis()-t>=2000){t+=2000;mqtt.publish("estufa/7/leitura",String(++n),false,1);} }`);
b('a14.e2',`RTC_DATA_ATTR unsigned int c; void setup(){Serial.begin(115200);c=c+1;Serial.printf("acordou=%d\\n",c);Serial.flush();esp_deep_sleep(3600000000ULL);} void loop(){}`,`RTC_DATA_ATTR int c=0; void setup(){Serial.begin(115200);} void loop(){Serial.println("acordou="+String(++c));Serial.flush();uint64_t s=60;s=s*60*1000*1000;esp_sleep_enable_timer_wakeup(s);esp_deep_sleep_start();}`);
r('a14.e2',`int c=0; void setup(){Serial.begin(115200);} void loop(){Serial.println("acordou="+String(++c));delay(3600000);}`);
b('a14.e3',NET+`RTC_DATA_ATTR int m[6]; RTC_DATA_ATTR byte k; void setup(){ m[k++]=analogReadMilliVolts(34); if(k>=6){ WiFi.begin("pomar","senha-da-rede"); mqtt.begin("broker.exemplo.com",net); for(int i=0;i<200&&WiFi.status()!=WL_CONNECTED;i++)delay(50); if(mqtt.connect("x"))for(int v:m)mqtt.publish("pomar/leitura",String(v),false,1); k=0; mqtt.disconnect(); WiFi.disconnect(true);} esp_sleep_enable_timer_wakeup(10*60*1000000ULL); esp_deep_sleep_start(); } void loop(){}`);
r('a14.e3',NET+`RTC_DATA_ATTR int m[6]; RTC_DATA_ATTR int k; void setup(){ m[k++]=analogReadMilliVolts(34); if(k>=6){ WiFi.begin("pomar","senha-da-rede"); mqtt.begin("broker.exemplo.com",net); while(WiFi.status()!=WL_CONNECTED)delay(50); mqtt.connect("x"); for(int i=5;i>=0;i--)mqtt.publish("pomar/leitura",String(m[i]),false,1); k=0;} esp_sleep_enable_timer_wakeup(600*1000000ULL); esp_deep_sleep_start(); } void loop(){}`);
b('a14.e5',NET+`RTC_DATA_ATTR int f[24]; RTC_DATA_ATTR int ini,q;
void setup(){ int mv=analogReadMilliVolts(34); if(q==24){ini=(ini+1)%24;q--;} f[(ini+q)%24]=mv; q++; int bat=2*analogReadMilliVolts(35); uint64_t min=60;
 if(bat>=3400){ min=15; WiFi.begin("pomar","senha-da-rede"); int n=0; while(WiFi.status()!=WL_CONNECTED&&n<80){delay(100);n++;} if(WiFi.status()==WL_CONNECTED){ mqtt.begin("broker.exemplo.com",net); if(mqtt.connect("geada-1")){ mqtt.publish("pomar/bateria",String(bat),false,1); while(q>0&&mqtt.publish("pomar/leitura",String(f[ini]),false,1)){ini=(ini+1)%24;q--;} mqtt.disconnect(); } } WiFi.disconnect(true); }
 esp_sleep_enable_timer_wakeup(min*60*1000000); esp_deep_sleep_start(); } void loop(){}`);
b('a15.e2',`float temperatura(int mv) { if (mv > 3000) return NAN; if (mv < 100) return NAN; float v = mv / 1000.0; float r = v * 10 / (3.3 - v); float k = 3950.0 * 298.15 / (3950.0 + 298.15 * log(r / 10)); return k - 273.15; }`,`#include <math.h>\nfloat temperatura(int mv) { return (mv >= 100 && mv <= 3000) ? 1.0 / (0.0033540 + 0.00025316 * log((float)mv / (3300 - mv))) - 273.15 : NAN; }`);
r('a15.e2',`float temperatura(int mv) { if (mv<100||mv>3000) return NAN; return map(mv, 1000, 1650, 45, 25); }`,`float temperatura(int mv) { if (mv<100||mv>3000) return 0; float r = 10000.0 * mv / (3300 - mv); return 1/(1/298.15+log(r/10000)/3950)-273.15; }`);
b('a15.e4',NET+`#include <math.h>
float temperatura(int mv){ if(mv<100||mv>3000)return NAN; float r=10000.0*mv/(3300-mv); return 1/(1/298.15+log(r/10000.0)/3950)-273.15; }
bool prim=true; int modo=-1; bool aberta=false,def=false; int ruins=0; float T=20; unsigned long tm=0,tp=0,tc=0,esp=1000; String f[60]; int q=0; bool aviso=false;
void msg(String &t,String &c){ if(c=="1")modo=1; else if(c=="0")modo=0; else if(c=="auto")modo=-1; }
void setup(){ pinMode(26,OUTPUT); WiFi.begin("viveiro","senha-da-rede"); mqtt.begin("broker.exemplo.com",net); mqtt.onMessage(msg); mqtt.setWill("obs/estado","offline",true,1); }
void loop(){ mqtt.loop(); if(!mqtt.connected()&&WiFi.status()==WL_CONNECTED&&millis()-tc>=esp){ if(mqtt.connect("obs")){mqtt.subscribe("obs/valvula");aviso=true;esp=1000;} else esp=min(esp*2,60000UL); tc=millis(); }
 if(millis()-tm>=500){ tm=millis(); float x=temperatura(analogReadMilliVolts(34)); if(isnan(x)){ if(++ruins==3){def=true;aviso=true;aberta=false;} } else { ruins=0; if(def||prim){prim=false;aviso=true;def=false;T=x;} T=T+constrain(x-T,-0.5,0.5); if(T>32)aberta=true; if(T<29)aberta=false; } }
 digitalWrite(26, def?LOW:modo<0?aberta:modo);
 if(millis()-tp>=5000){ tp+=5000; if(!def&&ruins==0){ if(q==60){for(int i=1;i<60;i++)f[i-1]=f[i];q--;} f[q++]=String(T,1);} }
 if(mqtt.connected()){ if(aviso&&mqtt.publish("obs/estado",def?"falha":"ok",true,1))aviso=false; if(q>0&&mqtt.publish("obs/temp",f[0],false,1)){for(int i=1;i<q;i++)f[i-1]=f[i];q--;} } }`);
r('a15.e4',NET+`void setup(){WiFi.begin("viveiro","senha-da-rede");mqtt.begin("broker.exemplo.com",net);} void loop(){mqtt.loop(); if(!mqtt.connected())mqtt.connect("a"); mqtt.publish("obs/temp","22.0"); delay(5000);}`);
for(const m of MISSOES)for(const e of m.etapas)if(e.tipo==='sketch')r(`${m.id}.${e.id}`,'','void setup(){} void loop(){}','void setup(){while(true){}} void loop(){}','void setup(){ int x = } void loop(){}');
const acha = k => { const [a, x] = k.split('.'); return MISSOES.find(m => m.id === a).etapas.find(e => e.id === x); };
let ruins = 0; const so = process.argv[2], falhou = (...m) => { ruins++; console.log('  FALHOU:', ...m); };
for (const [k, c] of B) if (!so || k.startsWith(so)) for (const s of [1, 77]) { const x = corrigirSketch(acha(k), c, 'pt', s); if (!x.ok) { falhou('recusou uma solução certa de', k, `(${x.tipo}, linha ${x.linha})`, tr(x.msg, 'pt'), '\n', c.slice(0, 160)); break; } }
for (const [k, c] of R) if (!so || k.startsWith(so)) { const x = corrigirSketch(acha(k), c, 'pt', 5); if (x.ok) falhou('aceitou um atalho em', k, c.slice(0, 160)); else if (!x.msg) falhou('recusou sem explicar em', k); }
console.log(`alternativas: ${B.length} certas e ${R.length} erradas, ${ruins} falhas`);
process.exit(ruins ? 1 : 0);
