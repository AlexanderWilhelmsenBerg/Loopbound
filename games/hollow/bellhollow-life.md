# Bellhollow households

The [village register](../../art-source/hollow/field/bellhollow-life.json) gives the artist a reason for each doorstep, a neighbour to connect it to and something the player might notice. Its notes can contain spoilers. The [field encounters](field/local_life.json) and [quests](field/quests.json) govern what the hero can learn.

## Read the village from the common

1. **South Gate.** A loaded wagon needs somewhere to pull in. Follow the wear of the wheels away from the main track. Leave the centre free for Toren’s handcart.
2. **Well Market.** The oldest layer is a proposed origin for the market. Growers and boat crews lined the edges of the fork to trade. Keep the well accessible as the day’s pitches fill up. An empty space between stalls can have a job.
3. **Bell Court.** The storm repairs already have a witness and a plaque. Let old and replacement wood sit side by side. Today a much smaller failure matters. A worn guide keeps Orren from clearing the road with two strokes.

These are staging directions. A painted sign never grants knowledge. Repairing the bell after bringing Bram through can show the drivers responding, but only a repair before the trip saves time. The ferry’s single chime belongs to a different repair.

## Follow a day downhill

* **Northfields and Granary Rise.** Between six and ten, count seed with Nell. She can tell by touch what to keep for Rue. The gleaner picks up fallen ears after the last sheaf goes up and saves long straw for the child who carries market baskets. At closing, the same road carries bruised fruit to the baker’s oven. Keep a hand basket distinct from a grower’s heavy sack.
* **Swallow Lane and High Lane.** Hang the laundress’s linen within her yard. A few doors away, Rue has the torn cuffs. Visit her at the market between noon and four to hear how long she will wait for payment. Above the market the student tests ink in the weather. Sema keeps the faded sheets too. The empty space on the brewer’s board is just big enough for the flower seller’s jug.
* **Millbank and Mill Quay.** Turn a wet creel over so the fisher can use it again. Ivo takes spare line in exchange for a dry patch of landing. The low boards are for loading and the high steps for getting clear of a flood. Between two and six in the morning, follow the last lamp to find out who thinks of the people climbing home.

The register describes an art direction for all 28 households. The eleven background workers have routes and connections to their neighbours. Use the existing encounters to hear about them. A character can mention an absent neighbour’s work without requiring both of them to be present. Keep a portable clue with its owner and a lasting habit at the house.

## Keep the register in step

* Give each key in [the daily rounds](field/residents/day.json) one entry under `households`. Keep the scheduled key even when the display name differs. For example, `patient` is Bram. His home pin is temporary lodging. Toren and Bram keep their existing appearance conditions.
* The `name` and `trade` identify the person. Use `house` for a short description of the exterior threshold. Read positions and hours from the daily rounds and [field sites](field/areas.json). Keep those numbers in one place.
* Use `ties` for a habit that matters to another person and `evidence` for a visual cue small enough to read at the door. The market workers’ private arrangements, such as the flower seller borrowing the brewer’s jug, are new design notes. Existing dialogue, including Nell saving seed for Rue, takes precedence. Check the [cast brief](village-design.md) before changing an occupation.
* Keep `title` and `text` on each history and economy entry. Identify proposed history in the text. Distinguish the Old Mill upriver from the working wheel in town. The knotted seed sack stays with Nell through both outcomes.

Review each view at walking scale with the stalls open and closing, then after a repair and after a reset. Confirm that a first-time visitor can infer a local custom without learning a hidden fact. Check [street routes](field/verify_districts.gd) before accepting new solid scenery.
