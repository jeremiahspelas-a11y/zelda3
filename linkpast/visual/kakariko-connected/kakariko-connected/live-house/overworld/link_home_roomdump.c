#include "src/zelda_rtl.h"
#include "src/assets.h"
#include "src/variables.h"
#include "src/dungeon.h"
#include "src/load_gfx.h"
#include <stdlib.h>
uint32 g_asset_sizes[kNumberOfAssets];
const uint8 *g_asset_ptrs[kNumberOfAssets];
static uint16 vram[32768];
static uint8 sram[8192];
int main(int argc,char**argv){
 if(argc!=4)return 1;
 FILE *fp=fopen(argv[1],"rb"); if(!fp)return 2;
 fseek(fp,0,SEEK_END);size_t size=ftell(fp);rewind(fp);
 uint8 *data=malloc(size);if(!data||fread(data,1,size,fp)!=size)return 3;fclose(fp);
 static const char sig[]={kAssets_Sig};
 if(size<88+kNumberOfAssets*4||memcmp(sig,data,48)||*(uint32*)(data+80)!=kNumberOfAssets)return 4;
 size_t offset=88+kNumberOfAssets*4+*(uint32*)(data+84);
 for(int a=0;a<kNumberOfAssets;a++){uint32 len=*(uint32*)(data+88+a*4);offset=(offset+3)&~3;
  if(offset+len>size)return 5;g_asset_sizes[a]=len;g_asset_ptrs[a]=data+offset;offset+=len;}
 g_zenv.ram=g_ram;g_zenv.sram=sram;g_zenv.vram=vram;
 memset(dung_torch_data,255,0x120);
 dungeon_room_index=dungeon_room_index2=atoi(argv[2]);player_is_indoors=1;
 main_tile_theme_index=atoi(argv[3]);Dungeon_LoadRoom();InitializeTilesets();Dungeon_LoadPalettes();Dungeon_LoadAttributeTable();
 fwrite(dung_bg2,2,4096,stdout);fwrite(dung_bg1,2,4096,stdout);
 fwrite(dung_bg2_attr_table,1,4096,stdout);fwrite(dung_bg1_attr_table,1,4096,stdout);
 fwrite(vram,2,32768,stdout);fwrite(aux_palette_buffer,2,256,stdout);
}
MemBlk FindInAssetArray(int asset, int idx) {
  return FindIndexInMemblk((MemBlk) { g_asset_ptrs[asset], g_asset_sizes[asset] }, idx);
}
