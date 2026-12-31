shader_type canvas_item;
render_mode unshaded;
#include "res://field/screen_lead.gdshaderinc"
void fragment() {
    COLOR=on_top(COLOR,SCREEN_UV);
}
