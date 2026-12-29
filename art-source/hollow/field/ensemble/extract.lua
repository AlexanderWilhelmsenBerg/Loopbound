-- Export only the two leads' eight painted profiles in the gathered pose.
-- Preserve registration. The rows are head, clothing, scarf and hair ties.
local root=assert(app.params.root)
local out=assert(app.params.out)
for _,name in ipairs({"Kestrel","Wren"}) do
    local sprite=app.open(root.."/"..name..".aseprite")
    assert(#sprite.frames==1056 and sprite.layers[4].name=="Portrait")
    local sheet=Image(512,256,ColorMode.RGB)
    for i=0,7 do
        for r,list in ipairs({{4},{2},{3},{1,5}}) do
            for _,index in ipairs(list) do
                local c=sprite.layers[index]:cel(i*132+43)
                if c then
                    sheet:drawImage(c.image,Point(i*64+c.position.x,(r-1)*64+c.position.y))
                end
            end
        end
    end
    sheet:saveAs(out.."/"..name.."-profiles.png")
    sprite:close()
end
