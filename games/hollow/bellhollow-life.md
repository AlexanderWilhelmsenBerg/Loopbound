# Bellhollow households

The [village register](../../art-source/hollow/field/bellhollow-life.json) gives the artist a reason for each doorstep, a neighbour to connect it to and something the player might notice. Its notes can contain spoilers. The [field encounters](field/local_life.json) and [quests](field/quests.json) govern what the hero can learn.

## Read the village from the common

1. **South Gate.** A loaded wagon needs somewhere to pull in. Follow the wear of the wheels away from the main track. Leave the centre free for Toren’s handcart.
2. **Well Market.** The oldest layer is a proposed origin for the market. Growers and boat crews lined the edges of the fork to trade. Keep the well accessible as the day’s pitches fill up. An empty space between stalls can have a job.
3. **Bell Court.** The storm repairs already have a witness and a plaque. Let old and replacement wood sit side by side. Today a much smaller failure matters. A worn guide keeps Orren from clearing the road with two strokes.

These are staging directions. A painted sign never grants knowledge. Repairing the bell after bringing Bram through can show the drivers responding, but only a repair before the trip saves time. The ferry’s single chime belongs to a different repair.

## Keep the register in step

* Give each key in [the daily rounds](field/residents/day.json) one entry under `households`. Keep the scheduled key even when the display name differs. For example, `patient` is Bram. His home pin is temporary lodging. Toren and Bram keep their existing appearance conditions.
* The `name` and `trade` identify the person. Use `house` for a short description of the exterior threshold. Read positions and hours from the daily rounds and [field sites](field/areas.json). Keep those numbers in one place.
* Use `ties` for a dependency and `evidence` for a proposed visual cue. The market workers’ private arrangements, such as the flower seller borrowing the brewer’s jug, are new design notes. Existing dialogue, including Nell saving seed for Rue, takes precedence. Check the [cast brief](village-design.md) before changing an occupation.
* Keep `title` and `text` on each history and economy entry. Identify proposed history in the text. Distinguish the Old Mill upriver from the working wheel in town. The knotted seed sack stays with Nell through both outcomes.

Review each view at walking scale with the stalls open and closing, then after a repair and after a reset. Confirm that a first-time visitor can infer a local custom without learning a hidden fact. Check [street routes](field/verify_districts.gd) before accepting new solid scenery.
