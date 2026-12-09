#include "snes/snes.h"
#include <stdio.h>
#include <stdlib.h>
unsigned char pix[512*480*4];
static void dump(Snes*s,char *d,int n){
 char f[512]; sprintf(f,"%s/%05d-%02x-%02x.ppm",d,n,s->ram[16],s->ram[17]); FILE*out=fopen(f,"wb");
 snes_setPixels(s,pix); fprintf(out,"P6\n256 224\n255\n"); 
 for(int y=0;y<224;y++)for(int x=0;x<256;x++){unsigned char*p=pix+(2*y+16)*2048+x*8;fputc(p[2],out);fputc(p[1],out);fputc(p[0],out);} fclose(out);
 sprintf(f,"%s/%05d-%02x-%02x.bin",d,n,s->ram[16],s->ram[17]);out=fopen(f,"wb");
 Ppu*p=s->ppu; fputc(p->mode,out);fputc(p->brightness,out); fputc(p->objSize,out);fputc(0,out); fwrite(&p->objTileAdr1,2,1,out);fwrite(&p->objTileAdr2,2,1,out);
 for(int i=0;i<4;i++){BgLayer *b=&p->bgLayer[i];uint16_t e[]={b->tilemapAdr,b->tileAdr,b->hScroll,b->vScroll,b->tilemapWider|(b->tilemapHigher<<1)|(b->bigTiles<<2),p->layer[i].mainScreenEnabled|(p->layer[i].subScreenEnabled<<1)};fwrite(e,2,6,out);}
 fwrite(p->cgram,sizeof p->cgram,1,out);fwrite(p->oam,sizeof p->oam,1,out);fwrite(p->highOam,sizeof p->highOam,1,out);fwrite(p->vram,sizeof p->vram,1,out);fclose(out);
}
int main(int argc,char**argv){
 if(argc<5)return 2;
 FILE*f=fopen(argv[1],"rb"); if(!f)return 2;
 fseek(f,0,SEEK_END); long size=ftell(f); rewind(f); unsigned char *rom=malloc(size); if(fread(rom,1,size,f)!=size)return 2; fclose(f);
 Snes*s=snes_init();if(!snes_loadRom(s,rom,size))return 3; snes_setPixelFormat(s,0);
 int limit=atoi(argv[3]),rate=atoi(argv[4]),prev=-1,events[100][2],count=0;
 for(int i=5;i<argc&&count<100;i++)if(sscanf(argv[i],"%d:%d",&events[count][0],&events[count][1])==2)count++;
 for(int n=0;n<=limit;n++){
  for(int i=0;i<count;i++){if(events[i][0]==n)snes_setButtonState(s,1,events[i][1],1);if(events[i][0]+2==n)snes_setButtonState(s,1,events[i][1],0);}
  snes_runFrame(s);
  if(n%rate==0||prev!=s->ram[16]){dump(s,argv[2],n);prev=s->ram[16];}
 }
 snes_free(s);free(rom);
}
