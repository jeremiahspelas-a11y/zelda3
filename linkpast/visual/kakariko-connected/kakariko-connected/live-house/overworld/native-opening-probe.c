// Link only the original opening routines from the repository's normal C engine.
// Small I/O stubs record native events instead of starting graphics or sound.
#include <assert.h>
#include <stdio.h>
#include "src/zelda_rtl.h"
#include "src/variables.h"
#include "src/player.h"
#include "src/sprite.h"
#include "src/sprite_main.h"
uint8 g_ram[0x20000];
static unsigned last_msg, blank, snore;
void Sprite_ShowMessageUnconditional(uint16 message) { last_msg=message; }
void Sprite_MoveXY(int k) { (void)k; }
void AncillaAdd_Blanket(uint8 a) { blank=a; }
void AncillaAdd_Snoring(uint8 a,uint8 y) { (void)y;snore=a; }

int main(void) {
 Link_TuckIntoBed();
 assert(blank==0x20&&link_x_coord==0x940&&link_y_coord==0x215a);
 LinkState_Sleeping();assert(snore==0x21);
 Uncle_AtHouse(0);
 assert(last_msg==0x1f&&sprite_ai_state[0]==1);
 COLDATA_copy0=0x30;COLDATA_copy1=0x50;
 int ticks=0;
 while(sprite_ai_state[0]==1&&ticks<200){frame_counter=ticks++;Uncle_AtHouse(0);}
 assert(ticks==65&&player_sleep_in_bed_state==1&&flag_is_link_immobilized);
 Uncle_AtHouse(0);assert(last_msg==0x0d&&music_control==3);
 frame_counter=0;Uncle_AtHouse(0);
 unsigned west=sprite_delay_main[0];assert(west==64&&sprite_D[0]==2);
 sprite_delay_main[0]=0;Uncle_AtHouse(0);
 unsigned south=sprite_delay_main[0];assert(south==224&&sprite_D[0]==1);
 sprite_delay_main[0]=0;Uncle_AtHouse(0);Uncle_AtHouse(0);
 assert(!flag_is_link_immobilized&&follower_indicator==5&&(sram_progress_flags&0x10));
 player_sleep_in_bed_state=1;link_countdown_for_dash=0;submodule_index=0;filtered_joypad_H=0x80;
 LinkState_Sleeping();
 assert(player_sleep_in_bed_state==2&&link_countdown_for_dash==4);
 link_countdown_for_dash=0;LinkState_Sleeping();
 assert(link_actual_vel_z==24&&link_incapacitated_timer==16);
 printf("{\"sleepPose\":true,\"messageIds\":[31,13],\"wakeFrames\":%d,\"musicCue\":3,\"uncleLegFrames\":[%u,%u],\"getUpInput\":true}\n",ticks,west,south);
 return 0;
}
