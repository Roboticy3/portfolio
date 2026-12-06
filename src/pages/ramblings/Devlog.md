---
layout: ../../layouts/MarkdownLayout.astro
title: "Devlog!"
description: "A log of development, served straight to your face."
---

# Premise and Jam
I'm aiming to submit to the [Cozy Winter Jam](https://itch.io/jam/willosuna-cozy-winter-jam) and build infrastructure for an ongoing RPG project. I've also been thinking a lot about math and how to make a good math puzzle game, possibly one that can be enjoyed by my students.

My premise is a lonely Yeti who passes his cold winter living in a cave engaging in his favorite hobby: [Peano algebra](https://proofwiki.org/wiki/Definition:Peano_Structure)! Through a series of proof-puzzles, the player learns addition, and subtraction. No matter the age or math level, the students I get seem to struggle a lot with their basic four functions. They just don't know how to add and subtract, and it gets in the way when something more complex like functions or polynomials gets introduced in their class. Peano algebra could be for this good because it covers these concepts in a way that is familiar, but not so easy that you could ignore the details.

The style of the puzzles is partially inspired by [Poesia and Goodman 2022](arxiv.org/pdf/2211.15864), though I haven't finished reading the paper yet. The idea of there always being a finite number of next moves is really smart, and I definitely want to emulate that.

I quickly designed a set of puzzles covering addition and subtraction, making a good scope for the game jam. The one complication with Peano algebra is that proofs in it are heavily dependent on  

The infrastructure around the puzzle game will be all CRPG, because that's the nature of my long term project. A top-down camera, dialogue and menu-driven gameplay, and progression diven via unlockable areas. Yeti will slowly build up the will to brave the great outdoors and tackle harder and harder problems.

Surely I won't succumb to the usual issues my videogame projects face, right? The infinite trying and retrying at minute problems, and staying up way too late doing so?

Well, I'm writing this at 2:30am. I have a motionless yeti model imported into Godot with passable hair physics.

..

Maybe I could have prioritized my time better. Maybe I could have gotten a real job with that energy. Oh well.

# Barely Working

It's the next day. My ideal with this project is to not fall into loops. One way of approaching this is to avoid programming. You may think that I'm about to vibecode my whole project. But the jam forbids AI-generated content. I also think this is lazy. Like, lazy about being lazy. Programmers have been getting crafty about not writing code for decades, and you don't need AI to do it.

Let's get this CRPG controller set up, for example.

Classic Role Playing Games typically feature a birds-eye-view camera perspective, where the user clicks to move their in-game "avatar." The avatar then navigates through the world on their own to reach the destination. I will achieve this in Godot using under 100 lines of code.

First, I made a low-poly Yeti in Blender.

![Yeti](media/Yeti.png)

This is actually a fairly technical model and rig, despite not having inverse kinematics. The fur is rigged so I can add physics later, though I might not have time. This was done by grouping the bones from the properties tab into "Fur" and "Deform", then selecting the fur bones, duplicating them, separating them into a new armature, parenting the fur to the new armature, then changing the armature modifier on the fur mesh to point to the original modifier.

The Blender file is exported to .glb for use in Godot. The duplicate fur armature is suffixed "-noimp", which makes Godot recognize not to import it.

Next, I opened the Godot editor and set up a scene with the Yeti standing still and a simple camera controller and 3d cursor. I did write some code for these, so lets get those out of the way.

```gd
class_name CameraController extends Node

@export var spring:SpringArm3D
@export var spring_point_a:Node3D
@export var spring_point_b:Node3D
@export var spring_exp := 1.05
@export var min_spring_length := 10
@export var max_spring_length := 30

func react_to_spring_length():
	spring.spring_length = clampf(spring.spring_length, min_spring_length, max_spring_length)
	
	var spring_factor = inverse_lerp(min_spring_length, max_spring_length, spring.spring_length)
	
	spring.transform = spring_point_a.transform.interpolate_with(spring_point_b.transform, spring_factor)

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	react_to_spring_length()

func _input(event: InputEvent) -> void:
	if event.is_action_pressed("z_in"):
		spring.spring_length /= spring_exp
		react_to_spring_length()
	elif event.is_action_pressed("z_out"):
		spring.spring_length *= spring_exp
		react_to_spring_length()
```

I'll count that as ~30 lines of code.

This script sets up a dynamic zooming camera that changes between two camera
"angles" (spring_point_b and spring_point_a), which are configured in the editor
as Node3Ds under a common parent. The position and rotation of these nodes are
used to control the camera's position and rotation. Then, a spring arm is used
to control the zoom.

![zoom setup image](media/zoomsetup.png)

Now, let's get a moving character with some animations. At first, I really
struggled with this! My goal was to use [JehenoThirdPersonController](https://store.godotengine.org/asset/jeheno/third-person-controller/) as a base. This provides a basic third person controller,
I would then replace the default "Godot Plush" character's animations with my
own Yeti animations, and whatever code they had for moving the character with
WASD with my controller for moving the character with the mouse.

After that, I just needed to add my custom nav logic. Simple plan.

I copied the model and animation logic out of the Jeheno character controller, and struggled to get it moving because I left behind all the logic that actually made the character move.

Instead, the trick is to just take the character wholesale. Godot breaks up units of your game into "Scenes". Jeheno's addon ships with a demo character scene called `player_character_scene.tscn`. I added it in its entirety into my character scene, then made it local. Godot stores scenes as "trees" of nodes. Each node has children in the tree, and at most 1 parent. By default, scenes hide their children. You can expose children on a scene using the "editable children" feature or the "make local" feature. I needed the make local feature, since I would be deleting nodes and that is not available with only editable children.

After my edits, here is the result:

![character setup](media/charactersetup.png)

 > The nodes with orange names are the ones being accessed via the editable children feature, while the ones in gray are being accessed as local copies.

## Initial Import
I'm going to note these steps in the order I did them, but none of them particularly depend on one another, and you could approach similar steps in whatever order best matches your priorities.

First, I hide the HUD. Then, I go to the CameraHolder and set the Camera sensitivity- sorry, camera *sensibility* -to 0. Then find the Camera (using "editable children" on the CameraHolder subscene), an set the Camera's `current` property to false. That is the end of the easy changes, unfortunately.

Then, I delete the GodotPlushSkin node, which contains the mesh and animations of the default character, and replace it with my Yeti glb file. I rename the root node to GodotPlushSkin. This breaks a few things because my Yeti glb has a different shape to its inner node tree to the original GodotPlushSkin, but we can fix it in 2 lines of code, so it's in budget.

The issue lies with these two lines in `godot_plush_skin.gd`, a script attached to the parent of my Yeti:

```gdscript
@onready var godot_plush_mesh = $GodotPlushModel/Rig/Skeleton3D/GodotPlushMesh
@onready var physical_bone_simulator_3d = %PhysicalBoneSimulator3D
```

Seasoned Godot users already know what's wrong (though, I'm not completely sure why the second line breaks, either way we have a solution). The statments above rely on the `$` and `%` operators, which are used to retrieve nodes from the scene tree using code.

Without getting too much into the weeds, these operators are static. If the shape of the scene tree changes, these operators can break. When I replaced the Godot plush character with my yeti, the shape of the scene tree changed, so these references broke.

I'm using the Godot Editor, which has methods to prevent this. I change these lines of code to essentially defer this retrieval logic to the editor:

```gdscript
@export var godot_plush_mesh:MeshInstance3D
@export var physical_bone_simulator_3d:PhysicalBoneSimulator3D
```

Then set the references from the editor. With the problem node selected, the right inspector panel now has two slots for me to assign references. 

![full setup](media/fullgodotplushsetup.png)

Rigging up the controller might also require configuring input actions through the project settings, but this is more of a general thing with Jeheno's addon than a specific step for my project. Make sure to only rig up actions for moving in four directions, and we're only rigging them up for testing! I'm going to replace keyboard movement with automated navigation through the terrain shortly.

I had to go into the AnimationTree node and do two things. First, since the structure of the character model changed, I have to remind the editor where the AnimationPlayer, the source of the animations, is. AnimationTree is a node that controls transitions between animations and animation-based logic. AnimationPlayer is actually responsible for driving and storing animation data, and lives under the .glb scene file. 

> If your .glb file doesn't have an animation player and you made it in Blender, make sure the Blender file has an armature, the armature has protected actions on it in the action editor (protected means the shield icon next to the action name is clicked), and that armature is included in the export.

This process is the same as telling the GodotPlushSkin where it's missing references went, selecting the AnimationTree and clicking the empty AnimationPlayer field in the inspector on the right to set the new one. After that, I had to edit the actual graph of the AnimationTree so that all the animations which previously pointed to GodotPlush animations now point to Yeti animations. You can avoid this by planning ahead and naming your animations to match the target's, or not making your own animations at all and using some kind of universal animation set.

Jeheno's animation tree particularly contains some dynamic animation logic: an independent footstep and walk animation which "add" together. The footstep animation triggers footstep sounds. I don't have an independent footstep animation, so I just delete this structure in favor of a simple walk animation. The same thing for the running animation, except I tweak the node for the walk animation so it plays back faster. One nice thing about CRPGs is that the zoomed out camera perspective lets you cheat a lot in the animation and modeling department.

Checklist
 - Camera.. sensibility, is 0
 - Jeheno's HUD is hidden
 - Model is replaced
 - fullgodotplushsetup is modified and GodotPlushSkin's references are reset in the editor
 - AnimationTree's AnimationPlayer reference is reset in the editor
 - Animations are renamed (if applicable)