// Capture the uploaded SNES ROM's original SPC700 program and DSP at 32 kHz.
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include "snes/apu.h"
static unsigned songptr(Apu *a){return a->ram[0x40]|a->ram[0x41]<<8;}
int main(int argc,char **argv){
 if(argc!=7&&argc!=8)return 2;
 int port=argc==8?atoi(argv[7]):0;if(port<0||port>3)return 2;
 FILE *in=fopen(argv[1],"rb"), *pcm=fopen(argv[5],"wb"), *trace=fopen(argv[6],"w");
 if(!in||!pcm||!trace)return 3;
 int which=atoi(argv[3]), secs=atoi(argv[4]);unsigned pc=strtoul(argv[2],0,16);
 Apu *a=apu_init();apu_reset(a);
 if(fread(a->ram,1,sizeof(a->ram),in)!=sizeof(a->ram))return 4;
 fclose(in);
 a->spc->pc=pc; a->romReadable=false;
 unsigned last=0;
 // Let the original driver initialize its registers before putting the track
 // number on SPC port zero, just as the SNES does.
 for(unsigned i=0;i<131072;i++){apu_cycle(a);a->dsp->sampleOffset=0;}
 a->inPorts[port]=which;
 for(unsigned int i=0;i<(unsigned)secs*1024000u;i++){
  apu_cycle(a);
  unsigned cur=songptr(a);
  if (cur!=last){fprintf(trace,"%u,%04x,%u\n",(i+31)/32,cur,a->outPorts[0]);last=cur;}
  if(a->dsp->sampleOffset==534){fwrite(a->dsp->sampleBuffer,sizeof(int16_t),1068,pcm);a->dsp->sampleOffset=0;}
 }
 if(a->dsp->sampleOffset)fwrite(a->dsp->sampleBuffer,sizeof(int16_t),a->dsp->sampleOffset*2,pcm);
 fclose(pcm);fclose(trace);apu_free(a);return 0;
}
