extends RefCounted
## The journey supplies the solar angle independently of the wind animation.
## Both lights orbit the moving camera in world X (east), Y (up), Z (south).
const PERIOD := 360.
var sun := Vector3.ZERO
var moon := Vector3.ZERO
var direction := Vector3.ZERO
var night := 0.
var dusk := 0.
var shadow := Vector2.ZERO
var strength := 0.
var reflection := Vector4.ZERO
var spring_center := Vector2.ZERO

func sample(seconds: float,view: Rect2,indoor: bool) -> void:
    var angle := TAU*(seconds/PERIOD+1./6.)
    sun = Vector3(cos(angle),sin(angle),-.52*sin(angle)).normalized()
    moon = -sun
    night = 1.-smoothstep(-.23,.25,sun.y)
    dusk = 1.-smoothstep(.025,.41,absf(sun.y))
    direction = sun if sun.y>=0. else moon
    var reach := .83/(.42+direction.y)
    shadow = Vector2(-direction.x,-direction.z*.85)*reach
    strength = lerpf(.34,.21,night)*smoothstep(0.,.19,direction.y)
    var glint := view.get_center()+Vector2(158.*direction.x,65.*direction.y-118.)
    reflection = Vector4(glint.x,glint.y,night,smoothstep(.01,.21,direction.y))
    # Map the same east-to-west arc onto the open strip between the two
    # spring boulders. Keep some parallax as the player changes banks.
    var drift := ((glint-Vector2(3070.,950.))*.06).clamp(Vector2(-10,-6),Vector2(10,6))
    spring_center = Vector2(3070.,1007.)+Vector2(70.*direction.x,17.*direction.y)+drift
    if indoor:
        night = 0.
        dusk = 0.
        shadow = Vector2(-.25,.32)
        strength = .17
        reflection.w = 0.
