/* Headless LakeSnes verifier. This never writes SRAM or ROM. */
#include "snes/snes.h"
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static int nFrame;
static int forced_mode;
static int requested_port, requested_value;
int trace_port(Snes *s,int port,int byte) {
  if (nFrame < 110 || (port == 0 && s->ram[16] > 4 && nFrame < 1800)) return byte;
  if (byte && !forced_mode)
    printf("%d,%02x,%02x,%d,%02x\n",nFrame,s->ram[16],s->ram[17],port,byte);
  if (forced_mode && nFrame >= 120) return (nFrame>=570&&nFrame<=571&&port==requested_port)?requested_value:0;
  return byte;
}
int main(int argc,char **argv) {
  if(argc<4) return 2;
  FILE *f=fopen(argv[1],"rb");
  if(!f) return 2;
  fseek(f,0,SEEK_END);long size=ftell(f);rewind(f);
  uint8_t *rom=malloc(size);
  if(!rom || fread(rom,1,size,f)!=(size_t)size)return 3;
  fclose(f);
  Snes *s=snes_init();
  if(!snes_loadRom(s,rom,size))return 4;
  FILE *pcm=NULL;
  int limit=atoi(argv[2]);
  forced_mode=strcmp(argv[3],"trace")!=0;
  if(forced_mode){
    if(argc!=6 || (requested_port=atoi(argv[4]))<1 || requested_port>3)return 2;
    requested_value=(int)strtol(argv[5],NULL,16);
    pcm=fopen(argv[3],"wb");if(!pcm)return 3;
  }
  int events[120][2], count=0;
  for(int i=4;!forced_mode&&i<argc&&count<120;i++)
     if(sscanf(argv[i],"%d:%d",&events[count][0],&events[count][1])==2)count++;
  int16_t samples[534*2];
  for(nFrame=0;nFrame<limit;nFrame++){
    for(int i=0;i<count;i++){
      if(events[i][0]==nFrame)snes_setButtonState(s,1,events[i][1],true);
      if(events[i][0]+2==nFrame)snes_setButtonState(s,1,events[i][1],false);
    }
    if(forced_mode && nFrame==570) {
      s->apu->inPorts[requested_port]=requested_value;
    }
    snes_runFrame(s);
    snes_setSamples(s,samples,534);
    if(pcm && nFrame >= 568)fwrite(samples,sizeof(int16_t),534*2,pcm);
  }
  if(pcm)fclose(pcm);
  snes_free(s);free(rom);
  return 0;
}
