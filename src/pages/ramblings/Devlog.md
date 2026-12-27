---
layout: ../../layouts/MarkdownLayout.astro
title: "Devlog!"
description: "A log of development, served straight to your face."
---

# This article
This article is an extensive devlog of pretty much everything I'm doing for this
project. It is not meant to be read in full. My goals are twofold. 

First. When I look for tutorials on how to do things in Godot online, I find 
that the gaps are not filled in: how does this feature integrate into the rest
of my game? If you want to use a feature that I'm using, you can follow along
the relevant contents to build it yourself. The code and assets for this particular
project are also open source on [my github](https://github.com/Roboticy3/YetiGame).
Good artists copy, great artists steal.

Second. I tend to "lose myself" when faced with a big, long horizon programming
challenge. I've talked about this already with [Lageta and Moon Science](../games/Lageta%20and%20Moon%20Science.md).
My hope is that writing things down more rigorously will help me see when I'm
being inefficient more quickly.

# Premise and Jam
I'm aiming to submit to the [Cozy Winter Jam](https://itch.io/jam/willosuna-cozy-winter-jam) and build infrastructure for an ongoing RPG project. I've also been thinking a lot about math and how to make a good math puzzle game, possibly one that can be enjoyed by my students.

Goals of the project are to build solid RPG systems that I can re-use later, and to not use AI. For longer term projects, I don't have anything against programming, or even making assets using AI on paper. But in my experience, not being prepared for the scope and exact architecture of your project can really backfire when you have a x100 developer that can get any feature "looking right" effectively instantly. I did consult chatbots about once a day when I got stuck on the first week, but their answers were low quality, and especially after the project got moving I really didn't use it anymore.

My premise is a lonely Yeti who passes his cold winter living in a cave engaging in his favorite hobby: [Peano algebra](https://proofwiki.org/wiki/Definition:Peano_Structure)! Through a series of proof-puzzles, the player learns addition, and subtraction. No matter the age or math level, the students I get seem to struggle a lot with their basic four functions. They just don't know how to add and subtract, and it gets in the way when something more complex like functions or polynomials gets introduced in their class. Peano algebra could be for this good because it covers these concepts in a way that is familiar, but not so easy that you could ignore the details.

The style of the puzzles is partially inspired by [Poesia and Goodman 2022](arxiv.org/pdf/2211.15864), though I haven't finished reading the paper yet. The idea of there always being a finite number of next moves is really smart, and I definitely want to emulate that.

I quickly designed a set of puzzles covering addition and subtraction, making a good scope for the game jam. The one complication with Peano algebra is that proofs in it are heavily dependent on  

The infrastructure around the puzzle game will be all CRPG, because that's the nature of my long term project. A top-down camera, dialogue and menu-driven gameplay, and progression diven via unlockable areas. Yeti will slowly build up the will to brave the great outdoors and tackle harder and harder problems.

Surely I won't succumb to the usual issues my videogame projects face, right? The infinite trying and retrying at minute problems, and staying up way too late doing so?

Well, I'm writing this at 2:30am. I have a motionless yeti model imported into Godot with passable hair physics.

..

Maybe I could have prioritized my time better. Maybe I could have gotten a real job with that energy. Oh well.

# Barely Working

Let's set up a basic CRPG controller.

Classic Role Playing Games typically feature a birds-eye-view camera perspective, where the user clicks to move their in-game "avatar." The avatar then navigates through the world on their own to reach the destination. I will achieve this in Godot using under 100 lines- uh, sorry, 200 lines of code.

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

Additionally, Jeheno's plugin creates Input actions at runtime. I prefer to manage my input actions through the project manager in the editor. To get rid of this, you just have to replace the implementation of `build_default_keybinding()` and `input_actions_check()` in `input_management_component.gd` with

```gdscript
func build_default_keybinding() -> void:
	InputMap.add_action("")


func input_actions_check() -> void:
	pass
```

Checklist
 - Camera.. sensibility, is 0
 - Jeheno's HUD is hidden
 - Model is replaced
 - fullgodotplushsetup is modified and GodotPlushSkin's references are reset in the editor
 - AnimationTree's AnimationPlayer reference is reset in the editor
 - Animations are renamed (if applicable)

In total, I've written at worst 40 lines of code. I spent another 10 writing this "rig" which basically lets me store nodes under a node that's not the character itself, while copying its position. I use this for the camera spring arm and navigation agent later.

```gdscript
extends Node3D

@export var target:Node3D

func _ready() -> void:
	top_level = true

func _process(_delta: float) -> void:
	position = target.global_position
```

Note also that I'm not doing evil tricks to save lines. Technically, gdscript syntax probably allows for all of these scripts to be expressed in a single "line" of text, but that betrays my point. The line count is a measure of how complicated the code is, writing out the code how I would write it normally. And 200 is not a lot.

It did not, however, save time. I admit that this took all day to set up. Reading and adapting code is about as hard as writing it from scratch, in some cases. Godot's developer community is not developed enough to provide extensible solutions for most game development problems. What I gain from this approach is two things. Credit and Completeness.

Credit is the opposite of Debt. By not writing code, I have avoided some technical debt. Because I am (mostly) blind to the inner workings of the character controller, it is a black box that I can shrink to a single point when analyzing the project as a whole. 

Completeness is stuff like the animation system. Really, I wish I could have kept the sounds, too, but that's mostly because I didn't prepare enough when making my animations. Usually, when I make a character controller, I don't have time to make these "little" details. As a programmer, I have a bad habit of prioritizing the systems.

Let's see if these properties extend to the rest of the project and pay off.

## Pathfinding

Setting up pathfinding in modern Godot versions is relatively easy. 

In my demo level, I add a NavigationMap node and reparent the level geometry to
it. After filling in the NavMesh in the inspector, I can bake the navigation
mesh.

Pathfinding can be relatively subtle. There are lots of subtle variants in how
it is implemented. For example, my game is relatively simple in that it will not
have moving obstacles, so I do not need to engage with the murky territory of
agent velocity and obstacles, but I went out of my way and included it anyway,
because I was interested in learning about it.

How your characters react to pathfinding can also be a sticking point. At least,
I've definitely failed to do this correctly more than once. 

For a CRPG, the desired behavior is a avatar that analyzes whether or not the
pathfinding target is "valid." e.g. "can I navigate to this position?" Then and
only then will the avatar navigate there. 

The default behavior is that, when a position is not reachable via navigation,
a pathfinding agent will compute a path that gets *as close as possible* to the
target. Stopping at whatever wall or ledge is in the way. This is undesireable
for a player-controlled pathfinding character, since it creates more unexpected
pathing behavior than a stricter behavior.

Anyway, to even start thinking about pathfinding, we need to rescue the input
logic from JehenoThirdPersonController into a custom script to act as a binder
between the avatar and the navigation logic.

Immediately, this "Credit" hopium dissolves and dies in a puddle of blood. It is,
in fact, not trivial to extract the controller logic. The controller logic in
Jeheno's addon does not live in it's own component. In fact, the more I look
at the code, the more I feel it was perhaps vibecoded, or at least made in a
hurry. Lots of references to nodes going unused. Slapdash state machines.
Circular references. I'm glad I added this early on in the project, considering
it defines a class just called `State`. That could definitely cause some conflicts if
you're integrating this with a heavier folder.

### Nevermind, I wasn't ready for Pathfinding

Ok. Let's think again about what this magic character controller is actually
doing for me.

It is:
 - Moving the character with player input
 - Handling gravity and jumps (not relevant for my use case)
 - Audio (could be cool, but I'm not using it currently)
 - Particles (haven't mentioned it, but there are footstep particles. Again, these didn't make it past my poor animation planning)
 - HUD (unused)
 - Rotating the character to face in a certain direction
 - Handling animations

That's the fabled completeness given to me by using an out of the box solution.
~57% of it doesn't apply to me and some important parts, particularly moving, don't work well enough.

I start by deleting everything under the PlayerCharacter CharacterBody node except for VisualRoot and CollisionShape, as well as ParticlesManager and MovementDust.

Some things I haven't mentioned yet that got cleaned up here:
 - FloorRaycast. Useful for detecting the floor for jumping. Modern Godot versions use a CharacterBody3D implementation that detects floors automatically, though some developers prefer the precision of a small area or raycast at the foot of their player character for detecting the floor. Similar techniques can be used for wall running, ledge grabbing, and other "character-centric terrain interactions".
 - StateMachine. A common abstraction for storing an managing states. I give this one a C+. The State class is just called `State`, which is not good, and the signal system for changing states has a strange signature to it. There are other addons I might try later that offer comprehensive state management systems, since this is a subtley difficult problem to solve in some cases.

Then, I remove the main PlayerCharacter script, and replace it with my own:

```gdscript
class_name AvatarBody extends CharacterBody3D


const SPEED = 5.0
const JUMP_VELOCITY = 4.5

var input_dir

func _physics_process(delta: float) -> void:
	# Add the gravity.
	if not is_on_floor():
		velocity += get_gravity() * delta

	# Handle jump.
	if Input.is_action_just_pressed("ui_accept") and is_on_floor():
		velocity.y = JUMP_VELOCITY

	# Get the input direction and handle the movement/deceleration.
	# As good practice, you should replace UI actions with custom gameplay actions.
	var direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()
	#var input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	if direction:
		velocity.x = direction.x * SPEED
		velocity.z = direction.z * SPEED
	else:
		velocity.x = move_toward(velocity.x, 0, SPEED)
		velocity.z = move_toward(velocity.z, 0, SPEED)

	move_and_slide()
```

This is actually barely modified from Godot's template CharacterBody3D script.
So, technically, I only wrote 3 lines of code, by changing the class name and
promoting `input_dir` to a class member.

Next, I set up a controller. This is where navigation is going to interface with
the character. For now, we're just going to wire it up to WASD for testing.

```gdscript
class_name CharacterController extends Node

@export var body:AvatarBody

func _physics_process(delta: float) -> void:
	body.input_dir = Input.get_vector("m_left", "m_right", "m_forward", "m_backward")
```

Now that's a good script. I'd say we did all that in about 8 lines. We can now
move our character again. Unfortunately, this isn't enough to reconnect the animations.

Animations will be the domain of the AvatarBody class, because I don't feel like
making any more scripts and I'm getting a headache. I didn't delete the AnimationTree
or it's data (I did change the state machine later to clean it up, but it doesn't matter for the sake of scripting), so I still have access to all those wired up animations.

```gdscript
class_name AvatarBody extends CharacterBody3D


const SPEED = 5.0
const JUMP_VELOCITY = 4.5

var input_dir:Vector2

@export var animation_tree:AnimationTree
@onready var animation_state_machine_playback:AnimationNodeStateMachinePlayback = animation_tree["parameters/StateMachine/playback"]

@export var visual_root:Node3D

func _physics_process(delta: float) -> void:
	# Add the gravity.
	if not is_on_floor():
		velocity += get_gravity() * delta

	# Handle jump.
	if Input.is_action_just_pressed("ui_accept") and is_on_floor():
		velocity.y = JUMP_VELOCITY

	# Get the input direction and handle the movement/deceleration.
	# As good practice, you should replace UI actions with custom gameplay actions.
	var direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()
	if direction:
		velocity.x = direction.x * SPEED
		velocity.z = direction.z * SPEED
	else:
		velocity.x = move_toward(velocity.x, 0, SPEED)
		velocity.z = move_toward(velocity.z, 0, SPEED)

	move_and_slide()

#update animation data
@export var visual_basis_turn_speed := 0.03
func _process(delta: float) -> void:
	if velocity.is_zero_approx():
		animation_state_machine_playback.travel("Idle")
	else:
		animation_state_machine_playback.travel("Walk")
		
		var visual_target := visual_root.global_transform.looking_at(global_position + velocity)
		visual_root.global_basis = visual_root.global_basis.slerp(visual_target.basis, visual_basis_turn_speed / 60.0 / delta)
```

That's about 15 lines, bringing the total tally up to ~50-60. Referencing the animation tree and its inner playback data is a little janky, and the contents of your square brackets and the arguments you pass into `travel()` would probably vary.

> `slerp` is what's going to restore that nice behavior of the model slowly turning to face the direction in which the avatar is moving. The "/ 60.0 / delta" is a trick to get `lerp` and `slerp` to work independent of frame time. Dividing by 60 just shifts the unit, since the constants needed for this are usually super small (0.03 / 60 = 0.0005, which doesn't render in the editor). 

![yetiwalkin.png](media/yetiwalkin.png)

A few more preliminaries before jumping into pathfinding:

To control the player with the mouse, and edit the game with the same mouse at
the same time, we have to decide when the game owns the mouse and when it doesn't.
This is done by changing `Input.mouse_mode`. Here is a script that can hook that
up to a special key, and record when the mouse clicks into the game to capture it
again.

```gdscript
class_name MouseCapture extends Node

@export var click_in = true

const INSIDE = Input.MOUSE_MODE_HIDDEN
const OUTSIDE = Input.MOUSE_MODE_VISIBLE

func _ready() -> void:
	Input.mouse_mode = INSIDE

func _input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.is_pressed() and click_in:
		Input.mouse_mode = INSIDE
	if event.is_action_pressed("d_edit"):
		if Input.mouse_mode == INSIDE:
			Input.mouse_mode = OUTSIDE
		else:
			Input.mouse_mode = INSIDE
```

Next, we need to give the mouse a physical being in the world for the player to
control. My solution is to attach this script to a Control. The Control will handle
click events. Then, this control can cover the whole screen, part of the screen,
or be covered by another menu, using Godot's powerful UI framework, making it
easy to decide when inputs should and should not be captured.

To make this script work, add a 3d node to the scene with a static body underneath it.
Connect the 3d node to `cursor_in_world` and the collider of the static body to `cursor_collision`.

You can also simplify the script to only rely on `cursor_in_world`.

```gdscript
class_name Cursor3D extends Control

@export var input_group := &"a_input" 

@export var cursor_in_world:Node3D

@export var debug_collision_toggle:Button
@export var cursor_collision:CollisionShape3D

@export var click_in = true

@export var mouse_over := false :
	set(new_mouse_over):
		if new_mouse_over == mouse_over:
			return
		
		set_physics_process(new_mouse_over)
		cursor_in_world.visible = new_mouse_over
		mouse_over = new_mouse_over


func _ready() -> void:
	
	mouse_over = mouse_over
	mouse_entered.connect(set.bind("mouse_over", true))
	mouse_exited.connect(set.bind("mouse_over", false))
	
	debug_collision_toggle.toggled.connect(cursor_collision.set.bind("disabled"), CONNECT_DEFERRED)

var viewport_position:Vector2
func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		mouse_over = true
		viewport_position = cursor_in_world.get_viewport().get_mouse_position()

func _physics_process(_delta: float) -> void:
	var camera := cursor_in_world.get_viewport().get_camera_3d()
	if !camera:
		push_error("No camera detected!")
		set_physics_process(false)
	
	var space := cursor_in_world.get_world_3d().direct_space_state
	var origin := camera.project_ray_origin(viewport_position)
	var normal := camera.project_ray_normal(viewport_position)
	var result := space.intersect_ray(
		PhysicsRayQueryParameters3D.create(
			origin,
			origin + normal * 100,
			1,
			[cursor_collision.get_parent()]
		)
	)
	
	DebugDraw3dSingleton.draw_ray(origin, normal * 100, Color.RED)
	
	if result:
		DebugDraw3dSingleton.draw_sphere(result.position, Quaternion.IDENTITY, 0.5, Color.RED)
		#print("setting position")
		cursor_in_world.visible = true
		cursor_in_world.global_position = result.position
		cursor_in_world.look_at(-cursor_in_world.global_basis.z, result.normal)
		
		if Input.is_action_pressed("m_nav"):
			if click_in: Input.mouse_mode = Input.MOUSE_MODE_HIDDEN
			get_tree().call_group(input_group, &"g_request_navigation", result.position, result.collider)
	else:
		cursor_in_world.visible = false
```

Yes, I realize the "click in" logic is duplicated. No that doesn't break anything. Anyway, this finally breaks
100 lines of code, as the rather heavy 3d cursor script weighs in at around 60,
and the mouse capture at 20. Bringing our total to ~140-150 lines.

I blame this mostly on hastiness. I'm tired at this point, and just want this stuff out of the way. I know the asset store hasn't had an impressive showing in this project so far, but it would be nice if I could just download something and make it work for my purposes quickly. Despite being a fairly common feature, I don't know if anything like that exists. I did find this "[Blender inspired 3d cursor for the editor](https://github.com/Dev-Marco/Godot-3D-Cursor)" on github, but that's not quite what I'm looking for.

The tactic of the 3d cursor is to use a *group*, a cool Godot feature for selecting nodes at runtime, to ask our CharacterController, which will soon be added to that group, a question: "can you please move the player avatar to the cursor?". Then, navigation logic will happen, overriding our old WASD motion.

Groups are a bad name for a good feature. They're more like named channels, or power lines, that you can send messages down for immediate retrieval. Much like the real electrical grid, you can't store anything in a group. But instant messages alone allow for some fairly powerful systems. Groups often stand in for the Component part of Entity Component System for Godot, where necessary, as they collect nodes into convenient, linear collections for iteration or calling methods.

Groups can speak across scenes. As long as one node says something to a group, and another node is loaded, and is a member of that group, the message will get through. Let's look at the next version of the CharacterController script to see how this works.

```gdscript
class_name CharacterController extends Node

@export var group := &"a_input"
@export var agent:NavigationAgent3D
@export var body:AvatarBody

func _ready() -> void:
	add_to_group(group)

func _physics_process(delta: float) -> void:
	var axis = Input.get_vector("m_left", "m_right", "m_forward", "m_backward")
	
	if axis.is_zero_approx() and agent.is_target_reachable():
		if agent.is_target_reached():
			pass
		else:
			axis = get_navigation()
	else:
		agent.target_position = body.global_position
	
	body.input_dir = axis

func g_request_navigation(position: Vector3, _collider) -> void: #thought I would need the collider later lol
	print("accepting navigation ", position)
	agent.target_position = position

func get_navigation() -> Vector2:
	#https://vav-labs.com/blog/3d-pathfinding-in-godot/
	var desired_velocity := Vector3.ZERO
	var next_path_position := agent.get_next_path_position()
	var direction := body.global_position.direction_to(next_path_position)
	direction.y = 0.0
	if direction.length_squared() > 0.0001:
		direction = direction.normalized()
		desired_velocity = direction * body.SPEED
	
	return Vector2(desired_velocity.x, desired_velocity.z).normalized()
```

Pre-flight checklist:
 - NavigationRegion3D is added to the level and navigation mesh is baked.
 - NavigationAgent3D is added to the player avatar and attached to the controller script
 - AvatarBody is attached to the controller script
 - Cursor3D has a visible shape attached to it so you can see where it is in the world.

At the cost of about 15 new lines to CharacterController, and the beefy Cursor3D, navigation works!

The character will avoid obstacles baked into the navigation mesh.

[Yeti walking with avoidance](media/navigation.png)

## Short reflection on first weekend
One thing that interests me is how similarly using other people's code feels
to using AI generated code. I knew that chatbots were basically plagiarism machines,
but to such a degree that doing one basically feels like the other was surprising.

My dedication to coding little started to slip a bit at the end. Planning did
seem to be the thing I was wanting more of at each step, so I'll be more careful
with future features.

# Losing myself already
I stayed up really late the next day (and the day after that.. look I *really* needed to do that audio pass, ok?) fleshing out the level design for the game.

I've gotten really invested in the environmental design, so much that it's taking
time away from the core mechanics. I really want to live in the Yeti's world,
you know?

I didn't set a code budget for this process, and ended up writing a lot of heafty
tool scripts for processing incoming Blender .glb files to collect spawn points,
rigidbodies, navmeshes, etc. 

I think it's time to establish the core gameplay loop before I completely fall into the void. Luckily, the design doc
I laid out did have a strong progression map for the puzzles. I know roughly where
all the puzzles go, what they will contain, and what their intended solutions will
be, which should help a lot with the implementation.

The puzzle system consists of four interlocking forces:
 - A dialogue system, which is the player's main way of interacting with the
 world.
 - A proof verification system, which puts the player's actions in dialogue
 against a test to see if they are correct.
 - In game time. 10 minutes in real life is one hour in the game. New dialogue
 nodes are worth 1 minute each.
 - Max tactics. The player has a maximum number of steps they can use in a puzzle.
 This starts at 3, and increases by 1 with each puzzle they solve. This is the
 secret sauce that lets me hone in the progression relatively easily.

The dialogue system is more or less standard. When walking around the world, the
player can interact with objects and interact with them by clicking. This should
have a different cursor shape to navigation for the sake of good communication,
and there should be a button to highlight all the interactables on screen.

Click on an object to interact with it. Then, a series of branching choices
shows up. 

There are known, good addons for this. I'm going to try using the colorfully named [Dialogue Manager](https://dialogue.nathanhoad.net/). I spent a good amount of time on previous iterations of my
RPG ambitions trying to implement my own, super awesome dialogue system with
*all* the features. This went poorly. I have designs for a better dialogue
system of the future, but the cost to implement it is high and there isn't a
lot of demand for it frankly. Dialogue Manager is good enough.

Dialogue is considered done when the UI is functional and looks nice, and the
player can have normal conversations throughout the world.

I think the code budget again for this is 200 lines. Dialogue can get out of
hand if you're not careful. We're not going to do a formal inventory screen or
menu. My original scope had a thought cabinet, but I'm cutting that since most
of what it unlocked makes more sense to make available instantly for simplicity.
This dialogue system will be a dialogue system and only that, with room to
interact with the proof system and time system later.

Oh, but one more thing.

We need cards.

See, for the proofs to work later, and for the dice rolls to work in my larger
projects, I need something to show up when the player "hovers" over a dialogue
choice. This object I call a "card." A piece of info or metadata about the
dialogue choice to inform you about it before you select it. They are very
popular in the roguelite genre, and often come with relic shops where you need
to preview item effects before making a purchase. 

This is not a standard feature, however, for visual novels. My hopeium is that Godot's base UI framework will be able to hold steady through
the chaos and keep the implementation of a card system over Dialogue Manager
simple. Let's see how it goes.

# Further and further down...
Today sucked!

Most of the day was spent poorly executing the wiring for selecting and pathing
to interactable objects in the world, which maybe, one day, will hold conversation
data.

The first thing I did was download Dialogue Manager to try it out. It's not that
intuitive on its own, so I deferred to a tutorial from the developer. I was very
anxious that I would not be able to inject dynamic dialogue nodes at runtime,
which would be a requirement for my puzzles. But this was really the least of my
worries.

Immediately, I got distracted, and started fiddling around with the system that would
show an outline around the objects. Both showing all interactable objects outlined
and outlining the current interactable object while the player is walking towards
it. This is, technically, outside of the scope I had planned ahead for in the
game, but it's a common quality of life feature for modern point and click
games, so it made sense here.

It turns out that the process of outlining a 3D mesh, in general, is actually
quite involved. While there are good out of the box solutions for the [shading](https://godotshaders.com/shader/pixel-perfect-outline-shader/). I had to go in and make sure all of my models were solid and
smooth for the industry standard technique of producing an inverse hull 
overlay material. If any of your outlined meshes are flat, or have sharp edges, this technique doesn't work. And my project had a whole flat-shading look already. With care, you can emulate a flat-shading look with smooth
normals, and I did try, but it was beyond my ability. Eventually, I had to cave in and just reshade everything smooth.

![Yeti in his kitchen with the interactable objects highlighted](media/yetikitchen.png)

I had been over-exerting myself over the last few days to keep working on the
game. [Something which I am personally against](../tutoring/You%20Can%20Do%20It.md).

Then, I got bogged down with the logic of selecting an interactable object. I do have an
isolated behavior for this, but it behaves slightly inconsistently, and not everything in the game respects it. This leads to a mechanic, a central mechanic, for selecting objects, that feels janky and all around miserable. This mechanic was so central to the game and so simple in my head that I didn't even think about writing it down, but it took all day and I don't even have a working implementation.

Dialogue Manager shows some promise. At least, I don't think my initial technical concerns will be much of an issue. My main concern is that I don't know enough about the UI to manage it properly. I've been able to get it to appear, but the developer doens't provide a method to make the UI disappear. It's supposed to disappear automatically when dialogue reaches a tagged END state, and my project for some reason does not do this. It's probably something to do with idempotence, since the conversation appears to restart whenever it should close, and the actions for selecting a dialogue choice and starting a conversation are similar.

When I wasn't failing to add new features, I was adding questionable refactors to the existing codebase, the idea being again that I want to reuse the code in this project in future projects. However, because I'm speeding to put so many systems together:
camera, player movement, animations, sound, dialogue. They feel very rough and strange. I don't feel comfortable with the idea of
using this code for other projects in its current state, and that made me more desparate to improve it. Not to mention desparate
to not think about the current load of features. Some of the refactors were ok, but one unit of bad code outweighs 10 units of good code. These systems deserve more care.

As it stands, the actual code I wrote for wiring the dialogue system to the existing code is also too complicated. Forget code budgets, I don't even want to know. And the fact that I wasn't counting shows some loss of control over the project and my initial goals. 

I did spend some time researching to see if there were any general RPG frameworks in Godot, kind of like [Cogito](https://github.com/Witoldinio/godot-Cogito), which is the same for immersive sims. This might actually still be a good direction. What Cogito has (or should have, at least) is a strong concept of what an interactive object is and what an interaction is. If it does, that would save me a lot of time.

Another interesting candidate I found was [Folded Paper Engine](https://foldedpaperengine.com/), an addon for Godot and Blender that super-glues the two software together into this horrible contraption where Blender is a game editor and Godot is a runtime. This was an attractive choice as I am currently using Blender as the editor for my levels, and a lot of the annoyance around working with this project is stemming from the .glb import pipeline. I had been manually running tool scripts on the imported scenes to assign groups to the imported nodes based on their names, which was then attaching them to the various game systems. You know what? That script is badass. I'm pasting it here.

```gdscript
@tool
class_name GLBPostProcess extends Node

## Do postprocessing on glbs
## -adding spawn points to spawn point group
## -adding dialogue to dialogue group
## -set collision flags
## -marking scene as edited

## TODO
## - prop collision sounds based on name

@export var spawn_name_filter := "spawn*"
@export var dialogue_name_filter := "dialogue*"
@export var navigation_name_filter:= "nav*"

@export var spawn_group := "m_spawn"
@export var dialogue_group := "d_interactable"
@export var dialogue_overlay_group := "d_interactable_overlay"
#@export var navigation_baking_group := "e_nav"

@export_tool_button("Post Process", "DirectionalLight3D") var callable = func ():
	if !Engine.is_editor_hint():
		push_error("This function needs to be run in the editor!")
		return
	
	var root = get_tree().edited_scene_root
	
	if !is_instance_valid(root):
		push_error("Expected valid edited scene root!")
		return
	
	for s in root.find_children("*", "", true):
		s.remove_from_group(spawn_group)
		s.remove_from_group(dialogue_group)
		s.remove_from_group(dialogue_overlay_group)
		#s.remove_from_group(navigation_baking_group)
		
		if s is RigidBody3D:
			s.collision_layer = 4 #Prop
			s.collision_mask = 15 #Terrain + Avatar + Prop + Cursor
	
	for s in root.find_children(spawn_name_filter, "Node3D", true):
		print("adding ", spawn_name_filter, " ", s)
		s.add_to_group(spawn_group, true)
		
	
	for s in root.find_children(dialogue_name_filter, "Node3D", true):
		print("adding ", dialogue_name_filter, " ", s)
		if s is CollisionObject3D:
			s.collision_layer |= 16 #dialogue detection
			s.set_meta("d_tags", s.name)
			s.add_to_group(dialogue_group, true)
		else: for s2 in s.find_children("*", "CollisionObject3D", false):
			s2.add_to_group(dialogue_group, true)
			s2.collision_layer |= 16
			s2.set_meta("d_tags", s.name)
		
		if s is GeometryInstance3D:
			s.add_to_group(dialogue_overlay_group, true)
		else: for s2 in s.find_children("*", "GeometryInstance3D", false):
			s2.add_to_group(dialogue_overlay_group, true)
	
	
	#for s in root.find_children(navigation_name_filter, "Node3D", true):
		#s.add_to_group(navigation_baking_group, true)
	#
	#var old_navigation_region := root.get_node_or_null("NavigationRegion_generated")
	#var navigation_region := old_navigation_region if old_navigation_region else NavigationRegion3D.new()
	#if !old_navigation_region:
		#navigation_region.name = "NavigationRegion_generated"
		#root.add_child(navigation_region)
		#navigation_region.owner = get_tree().edited_scene_root
	#
	#var navigation_mesh := NavigationMesh.new()
	#navigation_mesh.geometry_source_geometry_mode = NavigationMesh.SOURCE_GEOMETRY_GROUPS_EXPLICIT
	#navigation_mesh.geometry_source_group_name = navigation_baking_group
	#
	#
	#navigation_region.navigation_mesh = navigation_mesh
	#navigation_region.bake_navigation_mesh()
	
	EditorInterface.mark_scene_as_unsaved()
```

Not a one-size fits all solution, for sure. Since different projects will have different rules for groups and collision flags and so on, but it works.

Allegedly, Godot has an [EditorScenePostImport](https://docs.godotengine.org/en/stable/classes/class_editorscenepostimport.html) class which you can extend to do transformations on imported scenes, and I do believe this works, but I wasn't able to port my existing tooling to any effect at all. That was a real punch to the gut.

Folded Paper Engine is a little too.. weird? It's too weird. I should check it out later, because it's for people who hate programming. I love programming, but I code too much. The interface it provides to Godot likely would not give me the customizability I need to make what I want, but I won't speak conclusively about that.

## Two bug fixes

After a break, I was able to tackle two issues. One speaks to a fairly common software engineering mistake, while the other is an extremely common Godot mistake, so I think they're both worth bringing up.

First, I attacked the janky object interaction. Before, if you clicked on an object, I'd give it about a 20% chance that you would actually interact with the object, and a separate, independent 10% chance that the object's outline highlight, indicating that it is interactable, would render properly.

This was because I had accidentally implemented object interaction twice! This and another system were actually making each other worse. Simply removing one of the interaction systems, along with the extra system that was causing friction, with literally no other modifications, was half of the fix.

Earlier we implemented an "in-game cursor", a 3d object which sticks to whatever surface the user's mouse hovers over. I attached an Area3D to this cursor for the purposes of pushing props around. That mechanic was not essential. Much later, I attached a second Area3D for the purposes of detecting interactable objects.

![Screenshot of Godot Editor](media/yetibadcursor.png)

Ideally, this shouldn't cause a problem, but there was some bug with the physics where interactive objects, which were also props, could be pushed around, and interacted with, but could only be detected by one of these areas at a time, even if they were touching both. This lead to the first source of inconsistency. Object detection only worked for the part of the new area that wasn't touching the old area.

Since I didn't need the thing for pushing object around, I just deleted it, and that problem went away. Though it was fun.. I could tell the interaction area to also behave as a pusher area, though the pusher area was smaller for good reason since always pushing away the props you're trying to click on gets pretty annoying.

The first interaction system was a "selector" script, which was supposed to be the authoritative behavior for selecting objects. The selector decided, at any given time, if one object, all objects, or no objects were being selected (the all objects mode is used for highlighting all selectable objects at once, showing the player what's around when they press Tab). The second, more primordial selection script had sort of evolved out of the primordial goop of the rapidly complicating navigation logic for the Yeti avatar from earlier.

The problem is that pathing to an interactive object is not the same as pathing to a position. When pathing to a position, I want to have a path to that position exactly, or else I treat the path as invalid. When pathing to an interactable, I'm ok with a less perfect path, since the interactable might be part of a wall or ceiling which the player can see, but not get to. As long as the avatar moves clearly towards the object before starting dialogue, the effect of "interacting" with it is conveyed well. So, the CharacterController from earlier gained a member variable for the current (selected) interactable object, which was stored and updated independently of the selector's current selected interactable object. The disagreements led to inconsistent behavior: talking to objects that had not been highlighted, highlighting objects and not talking to them.

In this case, luckily, the design intent was clear: the selector script was the authoritative behavior for selecting objects. Cursor3D was updated to respect the state of the selector, and communicate that to CharacterController, and CharacterController was adjusted to be less of a loose cannon with its state management, removing the desync.

The second problem was also with object highlighting, but came from a different place. Now, say we applied the previous fix, and we know which object to highlight. Highlighting the object is good because it confirms for the player that they are interacting with the object they think they're interacting with. But the player doesn't see objects. They see meshes. Now, we have an object. Where is it's mesh?

An interactable object is detected through the physics engine using Area3D, therefore, it's always going to be some sort of CollisionObject3D. This is the parent class of StaticBody3D (stuff that doesn't move), RigidBody3D (stuff that moves a lot), and CharacterBody3D (stuff that moves occasionally), among others. These are all nodes, instanced in Godot's node hierarchy. Meshes are not collision objects. They are also nodes, but different nodes, elsewhere in the hierarchy.

To place a highlight on an object, you have to first *find* it's mesh. My solution to this was to scan the object's immediate children in the node hierarchy for meshes.

```gdscript
func give_single_body_highlight(b:Node) -> void:
	for c in b.get_children():
		if c.is_in_group(interactable_overlay_group):
			c.set("material_overlay", material_overlay)
```

However, this only worked on around half of the objects in the cave scene I had imported from Blender.

Godot supports a primitive toolset of [name suffixes](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_3d_scenes/node_type_customization.html) for Blender objects to determine their type and behavior. I am probably the most regular user in the world of this terrible feature.

It's pretty convenient at first. Blender supports batch-renaming of objects with Ctrl+F2, so you can change the suffixes of entire collections/selections easily. But it's easy to write yourself into corners with this approach. What I was really looking for with Folded Paper Engine and EditorScenePostImport scripts earlier was a better way to pass and process data between these two software. Because the defaults can be quite odd sometimes, and were at the root of this issue.

If you name an object "Box-col" in Blender and import it to Godot via .glb or just using the whole .blend file, Godot will interpret your command as "Make a MeshInstance3D 'Box' with a StaticBody3D child holding it's collision data".

![Screenshot of Godot Editor](media/yetistatic.png)

If you then name an object "Ball-rigid" in Blender and import it to Godot, Godot will interpret your command as "Make a Rigidbody3D 'Ball' with a MeshInstance3D child holding it's mesh".

![Screenshot of Godot Editor](media/yetirigid.png)

See the problem? The order changed! My function takes a CollisionObject3D- all StaticBody3D and RigidBody3D are CollisionObject3D -and searches its children. However, based on how Godot interprets Blender's object names, this approach will only work for the Rigidbody3D interactable objects, or "*-rigid" named objects imported from Blender. My patch fix was simply to check the parent for a mesh, also, covering the StaticBody3D case for imported files. That works for my purposes, but just barely. 

Really, the right thing to do would be to investigate this post import scripting nonsense until I can get it working, then simply transform interactive objects when they are imported so they have a script that references their mesh(es). But I don't feel like doing all that.

The reason that's the right solution, and not my hack fix, is because my hack fix still depends on the shape of the tree at runtime. This was a criticism I had of the JehenoThirdPersonController from earlier. It's tempting, with Godot's powerful tree structure, to use it. To use it to store nodes. To access nodes based on their position in the tree. The documentation encourages this! But I don't.

The problem is that trees change. They bend and rotate, and shed their leaves and grow new ones. The tree you looked at last frame might not be the same tree you're looking at this frame. The structure of the node hierarchy, in my experience and in my style of programming, is not generally very meaningful. So code that depends heavily on the structure of the tree and makes assumptions about it is bad and error prone. This is a practice I learned from 2 years of web front end development hell in college (see [Lageta](../games/Lageta%20and%20Moon%20Science.md), there's a reason this website is vibecoded). In web front end development, the HTML [DOM](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model) causes an even greater level of topological ultra-violence, so making assumptions about where a node is or what it is was generally a bad idea.

> While fixing these, I tried [CrabbyConsole](https://github.com/Bauxitedev/crabbyconsole) an addon for a developer console written in Rust. Rust Godot integration shows high promise from what I've played with in the past. I had trouble registering a custom command, though the basic functionality of this console is pretty fantastic and covers basically everything you need. I might keep it for the rest of the jam.

## Dialogue Manager Manager

It's late. 10:30pm. I've been working on this all afternoon. But the dialogue is bugging me. I swear I will treat myself with fair labor practices tomorrow. I'm helping with somebody else's project tomorrow, and find it much easier to manage myself in those contexts typically.

The only issue with the dialogue manager right now is that the UI doesn't close when it's supposed to. However, it also has a hallmark of stinky code that I don't like: a lot of important logic is negotiated through the UI. At least, that's the case for the example. Technically, this is something I can fix. Since the UI is separated from the core dialogue engine, nothing is stopping me from looking through it, understanding it, then making my own to suit my purposes while still getting the strengths of the Dialogue Manager addon. Working through that might also help sort-out the self closing logic, and lay out an implementation strategy for the card system. So strap in, boys, it's time to read some code.



```gdscript
#Copyright Nathan Hoad probably

extends CanvasLayer
## A basic dialogue balloon for use with Dialogue Manager.


## The dialogue resource
@export var dialogue_resource: DialogueResource

## Start from a given cue when using balloon as a [Node] in a scene.
@export var start_from_cue: String = ""

## If running as a [Node] in a scene then auto start the dialogue.
@export var auto_start: bool = false

## If all other input is blocked as long as dialogue is shown.
@export var will_block_other_input: bool = true

## The action to use for advancing the dialogue
@export var next_action: StringName = &"ui_accept"

## The action to use to skip typing the dialogue
@export var skip_action: StringName = &"ui_cancel"

## A sound player for voice lines (if they exist).
@onready var audio_stream_player: AudioStreamPlayer = %AudioStreamPlayer

## Temporary game states
var temporary_game_states: Array = []

## See if we are waiting for the player
var is_waiting_for_input: bool = false

## See if we are running a long mutation and should hide the balloon
var will_hide_balloon: bool = false

## A dictionary to store any ephemeral variables
var locals: Dictionary = {}

var _locale: String = TranslationServer.get_locale()

## The current line
var dialogue_line: DialogueLine:
	set(value):
		if value:
			dialogue_line = value
			apply_dialogue_line()
		else:
			# The dialogue has finished so close the balloon
			if owner == null:
				queue_free()
			else:
				hide()
	get:
		return dialogue_line

## A cooldown timer for delaying the balloon hide when encountering a mutation.
var mutation_cooldown: Timer = Timer.new()

## The base balloon anchor
@onready var balloon: Control = %Balloon

## The label showing the name of the currently speaking character
@onready var character_label: RichTextLabel = %CharacterLabel

## The label showing the currently spoken dialogue
@onready var dialogue_label: DialogueLabel = %DialogueLabel

## The menu of responses
@onready var responses_menu: DialogueResponsesMenu = %ResponsesMenu

## Indicator to show that player can progress dialogue.
@onready var progress: Polygon2D = %Progress


func _ready() -> void:
	balloon.hide()
	Engine.get_singleton("DialogueManager").mutated.connect(_on_mutated)

	# If the responses menu doesn't have a next action set, use this one
	if responses_menu.next_action.is_empty():
		responses_menu.next_action = next_action

	mutation_cooldown.timeout.connect(_on_mutation_cooldown_timeout)
	add_child(mutation_cooldown)

	if auto_start:
		if not is_instance_valid(dialogue_resource):
			assert(false, DMConstants.get_error_message(DMConstants.ERR_MISSING_RESOURCE_FOR_AUTOSTART))
		start()



func _process(_delta: float) -> void:
	if is_instance_valid(dialogue_line):
		progress.visible = not dialogue_label.is_typing and dialogue_line.responses.size() == 0 and not dialogue_line.has_tag("voice")


func _unhandled_input(_event: InputEvent) -> void:
	# Only the balloon is allowed to handle input while it's showing
	if will_block_other_input:
		get_viewport().set_input_as_handled()


func _notification(what: int) -> void:
	## Detect a change of locale and update the current dialogue line to show the new language
	if what == NOTIFICATION_TRANSLATION_CHANGED and _locale != TranslationServer.get_locale() and is_instance_valid(dialogue_label):
		_locale = TranslationServer.get_locale()
		var visible_ratio: float = dialogue_label.visible_ratio
		await dialogue_line.refresh()
		if visible_ratio < 1:
			dialogue_label.skip_typing()


## Start some dialogue
func start(with_dialogue_resource: DialogueResource = null, cue: String = "", extra_game_states: Array = []) -> void:
	temporary_game_states = [self] + extra_game_states
	is_waiting_for_input = false
	if is_instance_valid(with_dialogue_resource):
		dialogue_resource = with_dialogue_resource
	if not cue.is_empty():
		start_from_cue = cue
	dialogue_line = await dialogue_resource.get_next_dialogue_line(start_from_cue, temporary_game_states)
	show()


## Apply any changes to the balloon given a new [DialogueLine].
func apply_dialogue_line() -> void:
	mutation_cooldown.stop()

	progress.hide()
	is_waiting_for_input = false
	balloon.focus_mode = Control.FOCUS_ALL
	balloon.grab_focus()

	character_label.visible = not dialogue_line.character.is_empty()
	character_label.text = tr(dialogue_line.character, "dialogue")

	dialogue_label.hide()
	dialogue_label.dialogue_line = dialogue_line

	responses_menu.hide()
	responses_menu.responses = dialogue_line.responses

	# Show our balloon
	balloon.show()
	will_hide_balloon = false

	dialogue_label.show()
	if not dialogue_line.text.is_empty():
		dialogue_label.type_out()
		await dialogue_label.finished_typing

	# Wait for next line
	if dialogue_line.has_tag("voice"):
		audio_stream_player.stream = load(dialogue_line.get_tag_value("voice"))
		audio_stream_player.play()
		await audio_stream_player.finished
		next(dialogue_line.next_id)
	elif dialogue_line.responses.size() > 0:
		balloon.focus_mode = Control.FOCUS_NONE
		responses_menu.show()
		responses_menu.focus_first_item()
	elif dialogue_line.time != "":
		var time: float = dialogue_line.text.length() * 0.02 if dialogue_line.time == "auto" else dialogue_line.time.to_float()
		await get_tree().create_timer(time).timeout
		next(dialogue_line.next_id)
	else:
		is_waiting_for_input = true
		balloon.focus_mode = Control.FOCUS_ALL
		balloon.grab_focus()


## Go to the next line
func next(next_id: String) -> void:
	dialogue_line = await dialogue_resource.get_next_dialogue_line(next_id, temporary_game_states)


#region Signals


func _on_mutation_cooldown_timeout() -> void:
	if will_hide_balloon:
		will_hide_balloon = false
		balloon.hide()


func _on_mutated(mutation: Dictionary) -> void:
	if not mutation.is_inline:
		is_waiting_for_input = false
		will_hide_balloon = true
		mutation_cooldown.start(0.1)


func _on_balloon_gui_input(event: InputEvent) -> void:
	# See if we need to skip typing of the dialogue
	if dialogue_label.is_typing:
		var mouse_was_clicked: bool = event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.is_pressed()
		var skip_button_was_pressed: bool = event.is_action_pressed(skip_action)
		if mouse_was_clicked or skip_button_was_pressed:
			get_viewport().set_input_as_handled()
			dialogue_label.skip_typing()
			return

	if not is_waiting_for_input: return
	if dialogue_line.responses.size() > 0: return

	# When there are no response options the balloon itself is the clickable thing
	get_viewport().set_input_as_handled()

	if event is InputEventMouseButton and event.is_pressed() and event.button_index == MOUSE_BUTTON_LEFT:
		next(dialogue_line.next_id)
	elif event.is_action_pressed(next_action) and get_viewport().gui_get_focus_owner() == balloon:
		next(dialogue_line.next_id)


func _on_responses_menu_response_selected(response: DialogueResponse) -> void:
	next(response.next_id)


#endregion
```

There are also 2 other ~200 line scripts in the example UI for managing lines and choices each. But this should be enough to get the gist of it.

This script does not, unfortunately, reveal the mysteries of hiding the dialogue balloon. It does show some important considerations for someone considering to extend the dialogue system, however.
 - The left mouse button is hard-coded as a forward input, in addition to whatever is used as "next_action"
 - The script is responsible for invoking the audio stream playback from an arbitrary tag, so if I make a script, I have to take care of that too. I do want to do VA so that's good to know. 
 - Localization is also in this bucket of things the UI takes care of.

We can see one instance of hiding the dialogue balloon 1 10th of a second after a "mutation". Unless
a new dialogue line is opened in that time. According to the docs, a [Mutation](https://dialogue.nathanhoad.net/v4.x/conditions-and-mutations) is any event which may
affect the game state. I remember making a similar definition for "Evaluation"
events when I tried to make my own dialogue system. But what does that have to
do with closing the balloon?

This line of code probably just hides the balloon if the mutation is not *answered* in one tenth of a second. Since the engine is "stateless", it's probably looking to the user for help with resolving the mutation. If the user doesn't answer, and doesn't render a new line in 1 10th of a second, the dialogue balloon closes. And they say performance is dead!

That's my bet, at least, because otherwise this is a dead lead.

The best shot for my purposes is probably to refactor this script and just include the closing logic more explicitly. Dialogue Manager Manager :). Responsible for showing and hiding the UI, deciding what conversation to play, and so on. Out of time and energy for today.

# Up and down again

Most of the next day was spent with minor fixes. Boring, but impactful stuff. A
lot of the code works how I actually think it works now. I also spent some
time therapeutically assigning custom icons for all my custom scripts, so they
look different in the editor.

![Custom Node Icons](media/yetiicons.png)

> Custom Node Icons are by gleeson and can be downloaded from the asset store [here](https://store.godotengine.org/asset/gleeson/icodot/). As the screenshot shows, I also added a script for [LimboConsole](https://store.godotengine.org/asset/limbonaut/limbo-console/). I like these addons because they are lightweight compared to equivalents, though be warned the gleeson icons do just dump in your home folder, so it's worth downloading it manually as a zip and placing it in your addons folder. I also used a python script to change the colors of the gleeson icons en-masse to better match my light mode editor. I was truly doing anything except making the damn game.

I also took a short break to work on other things in my life. Over the course of
this day I stumbled across the reason my post-import scripts weren't working.

I was talking to another programmer about the idea, and checked the documentation
for [EditorScenePostImport](https://docs.godotengine.org/en/stable/classes/class_editorscenepostimport.html)
again to make sure I wasn't making anything up. The EditorScenePostImport script
expects to be set as the "custom script" field in the import settings for an
imported scene file. I was setting my custom scripts to the "root script" field,
which had no effect (the script wouldn't even attach, since EditorScenePostImport
doesn't inherit from Node. Still, it would be nice if this didn't fail silently.)

Since that documentation was written, the "custom script" field had been renamed
to "import script," which I guess makes sense.

![anger](media/yetiimporting.png)

Frustration aside, this was huge. I could now automatically process Blender files
to assign items to groups and give them metadata, which was my vector of attack
for wiring up the dialogue system.

This time, I'm going to present the hard questions *before* moving forward with the devlog:
 - Is this necessary? Do I need this to happen automatically though a fancy
 PostImportwhatever script?
 - Is this relevant? Are there higher priority things to be doing for the game
 right now?

The answers are No, and No. But I was so excited to finally have these things
working, that I didn't think twice about using them for everything. It's not
even necessarily a good design decision. Just convenient, in theory, for me.

Let's consider the case where I do reuse this code for a larger RPG, and maybe
get some funding and an extra pair of hands on the codebase. There's a decent
chance, if they are a hardcore programmer type, that they are an editorless type,
meaning they don't use the Godot editor. A lot of my techniques rely on the Godot
editor, as a software, being present and running. Two examples: EditorScenePostImport scripts, and managing most of my node references through @export variables. If a Vim-master or Kakouooner
deemed the Godot editor too inefficient for their blessed hands to use, they would find it fairly frustrating to work
on this project, and that honestly is a downside. I have met people like that.

If it works, it's convenient for me, because I can use Blender, a software I've
grown up with since middle-school, as a level editor. But that's only if *everything*
works, and we'll see the limits of that soon as I start to need more advanced
interactions than basic dialogue.

Additionally, this is a game with puzzle mechanics, multiple areas, a story arc,
other things that are more complex and interesting than this automation task. I
really should have just done it by hand for the course of the jam. Mind you, my
plan was to submit my project to the Cozy Winter Jam, but that ends in 2 days!
There's no way I'm going to make it in time. If I hadn't lost 3 days to
tinkering, I might have been a lot closer. 

That being said, this is the path I took, so it's worth explaining. 

## Getting dialogue data from Blender to Godot and into gameplay.
Godot will store the actual Dialogue assets and serve as an editor for the dialogue
via the DialogueManager addon. Blender will then reference the names of conversations
in it's node names like this: `dialogue-<Name>...` The post import script will
detect names of this pattern, and assign the metadata `{"d_conversation": "<Name>"}`
to the collider of that node, if available. Then, the raycast movement controller
will sample colliders in the scene, and when a character finishes navigating to
a collider, the controller will ask an InteractableSystem (50 lines for the new system + 10 lines for the new function in the controller. Slightly bloated) to do logic with the
interactable.

InteractableSystem is important for later, as I want to introduce items that have
simple, one-line "bubbles" for dialogue above their heads instead of full conversations,
as well as doors between areas. That script will be responsible for telling the
difference between the three based on the interactable's metadata.

Once InteractableSystem has made a decision, it passes it's decision to.. I'm
sorry, DialogueManagerManager (12 lines), to manage DialogueManager's subpar management of
the dialogue UI with finer control. This is, somehow, a good decision which pans
out for the better later. 

The way the import script works is similar to the old tool script, the main difference being
that, once I set the "import script" in all my scenes to my custom import script
(which can easily be done in batch), all that wiring happens automatically when
the Godot editor detects changes to that scene.

Much like the old tool script, in the new post import script (75 lines) I'm looking for one of two things which Blender
can export: a mesh with a physics body child, or the reverse.

```gdscript
...
	for s in root.find_children(dialogue_name_filter, "Node3D", true):
		
		var result := cmr_compiled.search(s.name) #"dialogue-([A-Za-z0-9]+)" 
		#so nodes named dialogue-Conversation... will get tagged as dialogue nodes with the conversation "Conversation" attached.

		var conversation = ""
		if result.get_group_count() >= 1:
			conversation = result.get_string(1)
		
		#print("adding ", dialogue_name_filter, " ", s, " with conversation ", conversation if conversation else "?")
		if s is CollisionObject3D:
			s.collision_layer |= 16 #dialogue detection
			
			#Conversation stored in metadata
			s.set_meta("d_conversation", conversation)
			s.add_to_group(dialogue_group, true)
		else: for s2 in s.find_children("*", "CollisionObject3D", false):
			s2.add_to_group(dialogue_group, true)
			s2.collision_layer |= 16
			s2.set_meta("d_conversation", conversation)
		
		if s is GeometryInstance3D:
			s.add_to_group(dialogue_overlay_group, true)
		else: for s2 in s.find_children("*", "GeometryInstance3D", false):
			s2.add_to_group(dialogue_overlay_group, true)
...
```

I did need some additional scripting to achieve the effect I wanted on the dialogue:
a Disco Elysium style vertical scrolling dialogue with choices at the bottom.

Luckily, the existing "balloon" example code provided by DialogueManager is very
well documented, and has a clear function which runs when a new dialogue line is
presented.

```gdscript
## Apply any changes to the balloon given a new [DialogueLine].
func apply_dialogue_line() -> void:
	mutation_cooldown.stop()

	progress.hide()
	is_waiting_for_input = false
	balloon.focus_mode = Control.FOCUS_ALL
	balloon.grab_focus()

	character_label.visible = not dialogue_line.character.is_empty()
	character_label.text = tr(dialogue_line.character, "dialogue")

	dialogue_label.hide()
	dialogue_label.dialogue_line = dialogue_line

	responses_menu.hide()
	responses_menu.responses = dialogue_line.responses

	# Show our balloon
	show()
	will_hide_balloon = false

	dialogue_label.show()
	if not dialogue_line.text.is_empty():
		dialogue_label.type_out()
		await dialogue_label.finished_typing

	# Wait for next line
	if dialogue_line.has_tag("voice"):
		audio_stream_player.stream = load(dialogue_line.get_tag_value("voice"))
		audio_stream_player.play()
		await audio_stream_player.finished
		next(dialogue_line.next_id)
	elif dialogue_line.responses.size() > 0:
		balloon.focus_mode = Control.FOCUS_NONE
		responses_menu.show()
		responses_menu.focus_first_item()
	elif dialogue_line.time != "":
		var time: float = dialogue_line.text.length() * 0.02 if dialogue_line.time == "auto" else dialogue_line.time.to_float()
		await get_tree().create_timer(time).timeout
		next(dialogue_line.next_id)
	else:
		is_waiting_for_input = true
		balloon.focus_mode = Control.FOCUS_ALL
		balloon.grab_focus()
```

The example code sets an existing line of dialogue in a black box. I need to
replace this with code that pushes a new line of dialogue to a stack of entries
in a VBoxContainer. Say I want to do this feature in under 200 lines. That means
I have about 50 lines of original code left to do this after all the previous
setup.

### Clean Code
The example UI that comes with DialogueManager UI treats the character and
dialogue line text as separate objects, while a vertical scrolling dialogue
does not. So the first step is to wrap these two objects into a scene.

I make a script "balloon_improved_dialogue_item.gd" and matching scene (13 lines),
then replace all of the references in balloon_improved.gd to a "dialogue_line"
or "character_label" with matching wrapper references to the balloon_improved_dialogue_item.

On the surface, this doesn't do anything, which is great! I have successfully
encapsulated these two objects into one. I was also able to move them in the
scene hierarchy under a ScrollBoxContainer and a VBoxContainer, which will handle
the vertical layout and the scrolling for me, without breaking anything. Since
balloon_improved.gd references the dialogue item via an `@export` variable, moving
the item through the scene tree in the editor updated the reference automatically.

![Example Balloon Scene Tree](media/yetiexample.png) ![Improved Balloon Scene Tree](media/yetiimproved.png)

Structurally different (a little visually different, too), functionally still the same. All the chess pieces are
being put into place. Now it's time to actually make them do something different. Instead of replacing one dialogue item, push more dialogue items into the feed. This is achieved by making a new script BalloonImproveddialogueFeed for the VBoxContainer holding the dialogue items, then taking all the references made in balloon_improved.gd to balloon_improved_dialogue_item and further replacing them with equivalent references to a new reference to balloon_improved_dialogue_feed.

```gdscript
class_name BalloonImprovedDialogueFeed extends Control

@export var max_items := 100
var items:Array[BalloonImprovedDialogueItem] = []
var current_item_index := 0
var item_count := 0

@export var scroll_container:ScrollContainer

@export var _template:BalloonImprovedDialogueItem

func _ready() -> void:
	if scroll_container:
		scroll_container.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_RESERVE
	items.resize(max_items)
	remove_child(_template)

func push_dialogue_line(dialogue_line:DialogueLine) -> BalloonImprovedDialogueItem:
	if max_items <= 0:
		return
	
	var new_item := _template.duplicate()
	
	new_item.character_label.visible = not dialogue_line.character.is_empty()
	new_item.character_label.text = tr(dialogue_line.character, "dialogue")

	new_item.dialogue_label.hide()
	new_item.dialogue_label.dialogue_line = dialogue_line

	#have to add child now so awaits on inner children work later
	add_child(new_item)

	new_item.dialogue_label.show()
	if not dialogue_line.text.is_empty():
		new_item.dialogue_label.type_out()
		await new_item.dialogue_label.finished_typing
	
	if item_count >= max_items:
		if is_instance_valid(items[current_item_index]):
			items[current_item_index].queue_free()
	else:
		item_count += 1
	
	items[current_item_index] = new_item
	current_item_index = (current_item_index + 1) % max_items
	
	_auto_scroll_down()
	
	return new_item

func clear():
	for i in items:
		if is_instance_valid(i):
			i.queue_free()
	current_item_index = 0
	item_count = 0

func _auto_scroll_down():
	if scroll_container:
		var tween := create_tween()
		var vscrollbar := scroll_container.get_v_scroll_bar()
		tween.tween_property(vscrollbar, "value", vscrollbar.max_value, 0.5).set_ease(Tween.EASE_IN_OUT)
		#fun fact, if the scroll container's vertical scroll mode is not set to "Reserve", the engine
		#slowly and painfully crashes: https://github.com/godotengine/godot/issues/108407
		#
		#two days of my life!

func get_current_item() -> BalloonImprovedDialogueItem:
	return items[current_item_index] if items[current_item_index] else _template
```

I actually wasn't able to get the feed script under 50 lines. The "two days of my life!" comment is inherited from a previous time I implemented a similar scrolling dialogue system. I couldn't figure out the behavior of automatically scrolling to the end, so I just copied my code from that earlier project.

Adapting the balloon_improved.gd script to match this actually involves removing some code. Besided replacing the `balloon_improved_dialogue_item` references with `balloon_improved_dialogue_feed.get_current_item()`, the ~10 lines of code for setting up the current item is replaced simply with `await balloon_improved_dialogue_feed.push_dialogue_line(dialogue_line)`. The result is Disco Elysium style scrolling dialogue, still minimally styled, powered by the DialogueManager addon. This is a good jumping off point for the puzzle system later.

I'm behind on the jam, and likely won't make the deadline. That's ok. The Cozy Winter Jam is not a competitive jam. Writing along with this project, I'm more interested in avoiding the common mental pitfalls that infect my projects, and how to avoid them in practice. If I could get the puzzle system up and running, and a few basic examples up in time for the deadline, though, that would be cool, and I will try to get two maps with puzzles by 10pm on Monday.

## Doors
I was feeling confident after I ran my post import script for parsing dialogue
data out of node names. It worked, after all. And it only took me.. maybe 2
hours to set up?

How hard could it be to extend this pattern for doors?

Doors are simply interactables which, instead of causing dialogue to open, cause
the map to change. Strictly speaking, I want two levels of map, one is called an
"area", and loads without unloading other loaded areas, and the next level up is
called a "map". Maps contain a set of areas, and changing maps does unload other
maps. However, this hierarchy is out of scope for the jam, I would just be
implementing maps with no sub-areas.

When moving from one map to another, you also need to know where to put the player.
For example, the main "Cave" map has 3 entrances, in addition to the central
spawn point where the player is first introduced to the game. Depending on which
door the player enters from, they spawn in a different place. 

So, I came up with a naming pattern. Much like the `dialogue-<Name>...` pattern
for dialogue interactables, doors have the pattern `door-<Map>-<Spawn Location>`.

After 3 hours of tinkering, I couldn't get this to work. There were a few issues.

First of all, before this point, doors had not been separated from the rest of the
map as their own objects. I had to go into Blender and make sure they were separated.

Second, the pattern for doors was more complex than dialogue. I'm not unfamiliar
with regex patterns, but for some reason, I wasn't able to get the nodes to "catch on".
When I did get the patterns to match, the `add_to_group` method, which was working
just fine for the dialogue nodes, appeared to do nothing for the door nodes. 
The post import scripting relies on the add_to_group method to function, so if
it doesn't work, I'm at an impass.

At that point, I was very tired. It was probably something obvious, but because
I was pushing myself again to grind out features, I just couldn't do it. 

Third. I had not implemented a map changing system before this point. This was surprisingly easy.
I looked up how to do it without blocking the main thread. This was my first time
doing it with a proper loading screen and everything. The result came out pretty nice.
But it was still another layer between me and the feature getting implemented.

Loading script is pretty cool. The CanvasLayer just sits idly over the rest of the game with a high layering priority, ready to black everything out with "fade_in", then fade out with "fade_in" in reverse when loading is done. Since the `finished` signal emits before the animation plays, any slow `instantiate` calls or other operations made synchronously with that signal prohibit the loading screen from going away. Not perfect, but it's more than enough for now.

```gdscript
class_name LoadingPanel extends CanvasLayer

@export var anim_player:AnimationPlayer

func _ready() -> void:
	set_process(false)

# https://uhiyama-lab.com/en/notes/godot/dynamic-loading-resource-management/
var current_path:String
func start(path:String):
	# 1. Request the load on a separate thread
	ResourceLoader.load_threaded_request(path)
	anim_player.play(&"fade_in")
	current_path = path
	set_process(true)

var result_resource:Resource
func _process(_delta: float) -> void:
	var progress := []
	var status := ResourceLoader.load_threaded_get_status(
		current_path, progress
	)
	
	match status:
		ResourceLoader.THREAD_LOAD_IN_PROGRESS:
			print("Loading: %d%%" % int(progress[0] * 100))
		ResourceLoader.THREAD_LOAD_LOADED:
			result_resource = ResourceLoader.load_threaded_get(current_path)
			print("Finished loading %s as %s" % [current_path, str(result_resource)])
			finish()
		ResourceLoader.THREAD_LOAD_FAILED:
			print("Loading %s failed", current_path)
			finish()
		ResourceLoader.THREAD_LOAD_INVALID_RESOURCE:
			print("%s is not a valid resource path in threaded request" % current_path)
			finish()

signal finished(result)
func finish():
	finished.emit(result_resource)
	anim_player.play(&"fade_in", -1, -1.0, true)
	set_process(false)
```

I stared and stared at my import script, but staring at my code unsurprisingly did
not make it behave any differently! The doors would not import into the scene
and would not work properly.

# Better doors and bubbles
Same as with the post import scripts, the solution came to me when I stopped
working on the game. I had to tab into Blender to save the file because unstashing
a change in my repo had caused a conflict in the main "Cave.blend" file. 
Immediately, I spotted the issue. 

Doors were named stuff like "door-LowerCave-cave": The "cave" spawn point in
the "LowerCave" map. Good. But something is missing. My postimport script
processes physics bodies already picked up by the imported, but nothing is
telling the importer to pick this up as one of those. I have to rename it
to "door-LowerCave-cave-col" to work. This was the case for all the door objects,
and that was why my postimport script was not working on them as expected.

Well, I did take a break. So let's criticize this approach to doors a little 
before actually going in and doing it.

`door-<Map>-<Spawn>` is error-prone, since the names of both the maps and spawns
may change (this is also true for dialogue, but here there's more obvious room
for improvement). We can make this better by only making the doors reliant on
one name: `door-<Door>`. Then, in a file or list of files, I can describe the
doors, describing which areas connect them, as well as adding other data later,
such as if I want to make a door have dialogue under certain conditions.

This way, we're only reliant on one name. If we make the door files godot scenes,
and load the two maps they connect as PackedScenes, they will even tolerate
map renames made in the editor automatically. 

When the player interacts with a door object, the interactable system will then
redirect their interaction to the appropriate door scene based on the door's metadata.
That door scene will then query the map change system I made earlier to change
the map. Even earlier, I made a player spawning system, which the door system can
also query to spawn the player at the appropriate position.

Now, if I was feeling greedy, I would preemtively try to automate all of this.
After all, what is a door but a directed edge to a spawn point? I can just grep
the spawn points in the post import script and barf out automatically generated
door scenes to a directory on import. But given how that kind of thinking has
treated me on this project, I'll file this thought away.

Along the way, I'll also add two commands to that developer console I added to
the project earlier, one for loading doors directly via their full path, and
one for forcing interaction with an object in the scene via it's nodepath. The
first one will help me debug that the door loading system works properly, while
the second will help me debug the interaction system separately.

I set up a MapLoadingDoor resource type, instead of a scene, to be more compact,
and logic to load doors instead of maps, and of course, it did nothing.

When I inspected the spawn points in the LowerCave scene, I realized the postimport
script was crashing when processing the LowerCave scene, and so it was failing to
acknowledge some updates I made to the spawn point needed for the door loading code to
recognize the spawn point as a valid spawn.

EditorScenePostImport scripts will put a popup over the editor saying "Did you
return a Node-derived object in the _post_import method?" If the answer is yes,
and the popup still appears, that means the _post_import method is exiting early
due to an error. By placing print statements in the import method, and tracking
where they stop appearing, I was able to exactly trace the crash to an invokation
of RegEx.search. That method is NEVER supposed to crash, but sure, whatever. The
ghost of bad automation is haunting my attempts to escape it.

```gdscript
	print("set spawn groups")
	
	for s in root.find_children(dialogue_name_filter, "Node3D", true):
		
		print("processing dialogue item ", s)
		
		var result := cmr_compiled.search(s.name)

		#statements stop appearing here, meaning the crash occured exactly at cmr_compiled.search(s.name)
		print(result.strings)
		var conversation = ""
		if result.get_group_count() >= 1:
			conversation = result.get_string(1)
		else:
			print("Dialogue candidate ", s, " had bad name pattern!")
			continue
		
		print("adding ", dialogue_name_filter, " ", s, " with conversation ", conversation if conversation else "?")
```

Well, while regex is nice, it's not the least powerful tool we can use here.

I've settled into a pattern for node names: `func-<tag1>-<tag2>-...`. This can
be achieved with a simple String.split call, which should be less(?) error prone
than the RegEx logic.

...

.............

It did take an hour, but the bad code has been unrolled. I don't think this is
entirely my fault, RegEx should not crash. But the main takeaway here is that postimport scripts are
finnicky. I think I will use them with more caution in future projects.

This new string split logic also made the postimport script shorter and cleaner,
making it a lot easier to at least detect door objects in the world and link
them to door resources. Before doing more postimport stuff, though, lets modify
the developer console command to open a door so it accepts a name instead of a
full path. This is how the DoorManager will decide which door to open, so it's
essential that this works before moving forward.

Currently, the command to open a door looks like this:

```gdscript
func sv_open_door(door_path:String):
	map_loading_system._sv_request_open_door(door_path)
```

That hides a bit, but not much. The door files are just resources that
store a map and a spawn location. The map loading system freezes or unloads the
current map, loads the next map, then requests the avatar spawning system to
place a Yeti at the desired location.

Here's the DoorManager script.

```
class_name DoorManager extends Node

@export_dir var door_sources:Array[String]
@export var door_name_suffix := ".tres"
@export var map_loader_group := &"sv_map_loader"

func lookup_door(door_name:String):
	var door_file_name := door_name + door_name_suffix
	for c in door_sources:
		var door_path := c.path_join(door_file_name)
		#Don't load the door yet, since that's the domain of the loading screen.
		if ResourceLoader.exists(door_path):
			return door_path
	return ""

func request_door(door_path:String):
	get_tree().call_group(map_loader_group, &"_sv_request_open_door", door_path)
```

DialogueManagerManager is very similar in shape. One thing I'm worried about, and
will check for later, is that when the game is exported and the .tres (text resource) files are
exported to .res (binary resource) files, these references will break, but we'll
cross that bridge when we get there.

If the console simply references the door manager, the following should work.

```gdscript
func sv_open_door(door_name:String):
	var path = door_manager.lookup_door(door_name)
	if path:
		door_manager.request_door(path)
```

It does*. I assumed this was enough testing to move on. After another hour of
scripting, everything was wired up, and the importing logic was also generally
more healthy. I had also taken the opportunity to actually write dialogue for
a lot of the random interactables in the world.

You can walk up to a door and interact with it, and it will take you to a new
map. Unfortunately, if you then go through a second door, two maps start to layer
on top of each other.

![Two maps layering on top of each other after going through two doors](media/yetilayering.png)

The issue is that the map loading logic identifies existing maps via a group. I
had neglected to add the root of the new map to that group. After all the
automation work I'm mysteriously obsessed with in this project, that step is
manual.

Godot can actually be wired to do it for you. If I simply make a "base scene"
for levels (just a Node3D added to the group), then make all future levels as
Inherited Scenes of the base scene, I'll never have to manually click that button
ever again. Doors now work. Cool.

## Decision Time
This isn't the only problem with the project at this point, though. If I want to
meet the jam deadline.. tomorrow!! I have to cut my puzzle game ambitions. I
had plans to implement it, but it's just out of budget. I have other things I 
want to work on. I'm still looking for a job. I'm still trying to move. It's
moreso a matter of priority.

Yeti's room is a mess! This was supposed to be a commentary on my experience with math, and how getting obsessed with problems sometimes came at the cost of my health. But I don't have time to make the actual math part. I think it would be much more rewarding to make a game
about cleaning up Yeti's abode. Making the bed. Patching the leak. Fixing the
broken cabinet. Setting up the bench. Taking the trash out. I could make an outdoor area where he gets wood to make a new
cabinet door, and can throw out trash in a dumpster.

Even that wouldn't make the jam deadline, but I could at least have it done by
this week. And most of the big technical challenges are over. I would need a
light inventory system to deal with the "puzzles" of fixing Yeti's room.

Since all the math puzzles have intended solutions, I could also hard-code them as
dialogue trees, instead of writing a proof verification system. 

Features:
 - 1 Outdoor area with dumpster, timber, driveway with frozen up car.
 - Weather effects (snow)
 - Slower walking in the snow
 - Different footstep sound effect in the snow
 - Low code inventory system
 - InteractionSystem interacts with inventory system
 - DialogueManager reacts to inventory system
 - Tool cabinet and exercise bike in lower cave. 
 - Tool cabinet has uncharged
 battery which can be charged by the exercise bike. 
 - Tool cabinet has jumper cables which can jump the car with the charged battery.
 - Tool cabinet has toolkit to fix the cabinet with lumber.
 - Drawing charcoal can be stowed away with lumber.
 - Puzzle solutions are all hard-coded.
 - Voiced radio conversation in lower cave. "You can come back to the real world whenever you want"
 - Intro and outro music. Radio music. Outdoor dramatic backing track.
 - Once all the trash is cleaned, coal is put away, the bed is made, and the car
 is charged, the player can drive off, winning the game.

That's still a lot of work. I was hoping to have this project out of the way by
today. I can't believe how lofty that is. I did vibecode a lot in college. Maybe
that's been giving me unrealistic expectations.

Ok. This is 14 tasks. I'm going to give myself 5 days to do it all. Around 5
tasks per day.

My first 5 tasks will be 
 - 1 Outdoor area with dumpster, timber, driveway with frozen up car.
 - Weather effects (snow)
 - Slower walking in the snow
 - Different footstep sound effect in the snow
 - Voiced radio conversation in lower cave. "You can come back to the real world whenever you want"

Then I will focus on the inventory system. For today, I still have two things
to do.

## Bubbles
While I was improving the postimport logic, I also laid out the interaction
framework for bubbles. Bubbles are like a lighter version of dialogue. They
appear briefly over an entity, displaying a little text, then disappear. This
was one of my favorite features from Disco Elysium, because it added so much to
the world without being intrusive. 

In this game, some interactive objects will contain a bubble instead of a full
conversation. The InteractableSystem will then ping a BubbleManager with the
object and the bubble text, and the bubble manager will show a short dialogue
over the "head" of that object (it's center in most cases.)

Since the game can already detect when it wants to show a bubble, I'll start by
creating the bubble UI.

The bubble UI is another copy of the DialogueManager example balloon. This time,
instead of making it into a vertical feed, I'm making it into a clock-based
automoton that automatically progresses through dialogue until it runs out, then
closes. Every 5 seconds, a dialogue choice is chosen based on BalloonBubble (copied script from example_balloon.gd) and its current `dialogue_line.responses`. If no responses remain, the bubble closes using
an AnimationPlayer. The AnimationPlayer is also responsible for setting the bubble to not be visible.

The total changes amount to 25 lines of code. Let's see if I can keep this feature under 200.

I also changed the layout of this scene in the editor so that there is no
visible response menu, and the dialogue grows its container instead of wrapping,
both of which are better for UI elements positioned over objects in the world.

The new BubbleManager holds a set of BalloonBubbles. When asked to show a bubble
on an interactable, it should pick a bubble from it's instance list, and attach
it to the target.

I'm trying to avoid a pitfall that killed one of my other projects intended for
play on the web, which is that repeatedly creating and deleting objects is very,
very expensive. Since multiple bubbles can be visible on screen at one time,
BubbleManager ensures that A. this amount is limited, and B. these bubbles are
allocated ahead of time. Probably not necessary for this project, though. If it
poses problems, I should remove the feature for being an unnecessary source of
complexity.



After another few hours, the bubbles are working! I added additional checks too
to make sure the same interactable doesn't get multiple bubbles at the same time.
I think I did it in budget, too. Let's see.

```gdscript
class_name BubbleManager extends Node

@export var max_bubbles:= 10
var bubble_instances:Array[BalloonBubble] = []

@export_dir var conversation_sources:Array[String]
@export var conversation_name_suffix := ".dialogue"

@export var dls:DirectoryListSearch
@export var ui_root:Node

@export var _template:BalloonBubble

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	remove_child(_template)
	
	bubble_instances.resize(max_bubbles)
	for i in max_bubbles:
		bubble_instances[i] = _template.duplicate()
		bubble_instances[i].visible = false
		bubble_instances[i].position = Vector2.ONE * 200 * (i + 1)
		ui_root.add_child(bubble_instances[i])

func _find_unused_bubble_idx(bubble_data:DialogueResource) -> int:
	var lowest_available := -1
	for i in max_bubbles:
		if lowest_available == -1 && !is_bubble_active(bubble_instances[i]):
			lowest_available = i
		if bubble_instances[i].dialogue_resource == bubble_data:
			return -1
	return lowest_available

func is_bubble_active(bubble:BalloonBubble):
	return bubble.visible

func lookup_bubble(bubble_name:String) -> DialogueResource:
	return dls.lookup_and_load(bubble_name, conversation_name_suffix, conversation_sources, "DialogueResource")

func request_bubble(bubble_data:DialogueResource, interactable:Node) -> int:
	var idx := _find_unused_bubble_idx(bubble_data)
	if idx == -1:
		return idx
	
	var bubble := bubble_instances[idx]
	bubble.interactable = interactable
	bubble.start(bubble_data)
	
	return idx
```

50 lines for the manager. DirectoryListSearch is an abstraction made for behavior
used by DialogueManagerManager and DoorManager. If something goes wrong with my
scheme of loading resources from a list of directories later, like I suspect it
will, I'll also be able to isolate it to that class. Since that saves as much
code as it adds at least, I won't count it for this feature.

```gdscript
func position_bubble() -> void:
	var camera_found:Camera3D
	var viewport_found:Viewport
	if interactable:
		viewport_found = interactable.get_viewport()
		if !viewport_found:
			viewport_found = get_viewport()
		
		if viewport_found:
			camera_found = viewport_found.get_camera_3d()
	
	if viewport_found:
		if interactable is Node3D and camera_found:
			var v_pos := Vector2(camera_found.unproject_position(interactable.global_position))
			position = v_pos + offset * Vector2(viewport_found.get_window().size)
		else:
			var size := viewport_found.get_window().size
			if size.x > 200 and size.y > 60:
				position = Vector2(randf_range(100, size.x - 100), randf_range(30, size.y - 30))
			else:
				position = size * 0.5
```

This is code I added to BalloonBubble. For 20 lines, it positions the bubble
each frame.

```gdscript
extends Node

@export var balloon_bubble:BalloonBubble

func auto_respond():
	
	if !balloon_bubble:
		return
	
	if !balloon_bubble.dialogue_line:
		return
	
	var responses := balloon_bubble.dialogue_line.responses
	#print("auto responding to ", responses)
	if responses.is_empty():
		balloon_bubble.finish()
		return
	
	balloon_bubble.next(responses[0].line_id)


func _on_timer_timeout() -> void:
	auto_respond()
```

This is the script that progresses bubble dialogue automatically. This way,
I can make bubbles actually have quite elaborate structure while still being
noninteractive. 25 lines. Probably a little over 100 total for the whole feature.

![Screenshot with bubbles](yetibubbles.png)

And that's it! There's some extra 1 line changes here or there so the old systems
cooperate, but that's all the big stuff. Just one problem. Doors broke.

Now that the structure of the interactable system is better defined, most
problems are absolutely destroyed by Godot's breakpoint system. Most good
code environments have one. Just drop a point on any line of code in the codebase,
and when that line of code is passed, execution is suspended and you're shown
a snapshot of the program state, including a stack of which functions have been
calling which other functions.

It turns out, when I changed my file loading to be handled by DirectoryListSearch,
I accidentally changed the return type of BubbleManager's function to search for
a bubble from DialogueResource to void, meaning the InteractableSystem couldn't
confirm a bubble exists before opening it. 

## Applied Bubbles
One thing I really wanted to do with bubbles was place a trigger in the map that
plays a bubble over Yeti's head. 

There's a point in LowerCave where you can kick a roll of toilet paper into the
"John" (internal name), a cavernous hole with a special collider on it to stop the player from
falling in. If I put a trigger in that hole that detects the toilet paper, I
could have a bubble appear above Yeti's head like "Why did I do that!?"

First, I need a script for the toilet paper to tell the John who done it.

```gdscript
class_name RigidbodyMemory extends Node

##Remember entities that interact with this body

@export var body:RigidBody3D
@export var memory_group := &"a_body"
@export var memory_size := 10

var memory:Array[PhysicsBody3D]
var next_memory := 0

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	memory.resize(memory_size)
	
	body.contact_monitor = true
	body.max_contacts_reported = max(body.max_contacts_reported, 1)
	body.body_entered.connect(_on_body_entered)

func _on_body_entered(b:Node):
	if memory_size < 1:
		return
	
	if b.is_in_group(memory_group):
		print("remembering ", b, " at ", next_memory)
		memory[next_memory] = b
		next_memory = (next_memory + 1) % memory_size

func get_most_recent() -> PhysicsBody3D:
	var current_memory := (next_memory + memory_size - 1) % memory_size #fun fact, negative modulos don't work in gdscript.. at least not the last time I checked.
	var candidate := memory[current_memory]
	if is_instance_valid(candidate):
		return candidate
	return null
```

Circular buffer, my one and only.

Then, all the John area needs to do is read that memory, and look for a "head"
node that's below that memory in the scene tree to select a location for the bubble.

```gdscript
extends Area3D

@export var bubble_manager_group := &"sv_bubble_manager"
@export var head_group := &"a_head"
@export var memory:RigidbodyMemory

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	body_entered.connect(_on_body_entered)

func _on_body_entered(body:Node):
	if body.name.contains("ToiletPaper"):
		var recent := memory.get_most_recent()
		var head_found :Node
		for h in get_tree().get_nodes_in_group(head_group):
			if recent.is_ancestor_of(h):
				head_found = h
				break
		get_tree().call_group(bubble_manager_group, &"_sv_request_bubble", "ToiletPaperWhy", head_found)
```

![Video of feature working](https://drive.google.com/file/d/1xoBoCGUhO_t4OYyca3GesRmDGUhu0BqB/view?usp=sharing)

First try!

I'm out of time for today. I'm not sure if I have time to actually execute the
plan that I made earlier without incurring too much stress, but if I have a day to
put aside, I'll see if I can put it towards this.

## Reflection for today
I have a good set of systems. What I would probably change first if I were scaling this
up to a larger RPG is the character controller / character avatar complex. It
still has some stink from the Jeheno controller and the parts that I did make were
very rushed. What definitely want to keep is the code for interacting with a
world using a mouse cursor and interacting with objects. That's a great basis
from which I could further customize a UI, build more areas and interactions, 
write dialogue, and generally produce experiences from.

I do have time tomorrow, but I think it would be smart to step back from this
project for at least a day, since the first "leg" of implementing basic movement and interaction is over,
and I'm really, really tired. And I have work on Tuesday. So it's probably (hopefully)
going to be a few days before I continue this devlog.

# Intermission: Crisis
Last night I found that the game was running poorly in the web. There's a lot of
superstition around web performance in Godot, but my gut feeling was correct:
audio. I had to convert the audio files from .wav to .ogg for sfx and .mp3 for
music. It was a little tedious, but I have ffmpeg downloaded as a terminal utility, so I just went through and converted all the assets I needed in place, then rewired them in the editor. I did try to do this through a script, but generating the arguments for the ffmpeg subprocesses was a too awkward and I only had around 15 files to convert anyway, so I just did it manually. This fixed the lag, at least on my computer. 

However, that process revealed some files in the git repo that I saw as "noise."
Cache files, basically. Build artefacts, Ableton recording samples. I thought I
had added these to .gitignore earlier, but I clearly didn't. They have been sitting
in my git history and updating for a long time.

I decided to try a new tool, [git-filter-repo](https://github.com/newren/git-filter-repo),
to revise the history. I ran a command based on the guides on their github page
to doctor a folder from the version tree, and could only watch in horror as git-filter-repo proceeded to, very efficiently, delete my
entire repo from my computer.

Ok. No problem. Luckily, I recently pushed to GitHub. I can make a fresh clone. 
But in the fresh clone, the Godot editor crashes on startup. Even in recovery
mode, I can't open the project.

My solution was to go to sleep. I didn't intend to put hours into the project
on that day, I just wanted to deal with the web performance. Maybe the problem
would fix itself?

> The "good" news is that the bug I predicted earlier about doors not working in exported games was correct! In the browser, Yeti is truly stuck in his cave forever. But because I predicted the bug and its cause correctly, I was able to fix that relatively quickly.

# Patience Rewarded
The next day now, the problem partially fixed itself. I can launch the project
in recovery mode. That means the crash is caused by one of 4 things:
 - Tool scripts... Uh oh
 - EditorPlugin scripts. We don't have any of these.
 - GDExtension addons. LimboConsole has a GDExtension binary. We could try disabling it.
 - Scene loading. We do have a good variety of scenes, but I don't think this is the cause.

The ever problematic EditorScenePostImport script is a tool script. I haven't
mentioned it, but it's been causing crashes here and there. It's possible that
it's good behavior is relying on the scene being fully imported already, so
recloning the project, and thus reimporting all scenes with the postimport script,
puts the editor into a crash loop. The first thing I will try is adding a lot
more error handling to that thing. 

If that doesn't work, I'll try disabling LimboConsole. There could be an issue
with that plugin, after all.

Luckily, my first approach solved the problem. For some reason, checking for
null nodes in a post import script where, let me remind you, the nodes are
just abstract representations of objects in the glb file on the disk, and should
never be null, fixes the crash. That's two issues with these postimport scripts
now that really shouldn't exist. These are the kinds of errors that make people
recede into only ever writing in uber-type-safe languages. A rust extension would
have not even compiled without making me account for the null case. Oh well.

The editor now loads. Unfortunately, the game launches to the grey screen. After
some debugging, I was able to add a check to the spawner system that prints an
error when no suitable spawner was found to place the player character. Indeed, 
this is the source of the error.

This was happening because the game scenes had simply not reimported using the
updated postimport script yet, still behaving like it didn't exist at all because
of the earlier Recovery Mode project launch. Reimporting the game scenes fixed 
the issue.

I was also able to at least delete the noisy files from the current version of the
repo, and add these directories to the .gitignore for future versions, along with
the relevant fixes.

Well that's one hour of the day gone.

My priorities on the todo list have changed since writing it. I have different
ideas on how I want to approach the rest of the game content now. 

## Writing
The game systems are largely complete. Arguably still needed are:
 - Some kind of logic for the progression system
 - Dialogue cards to mimic a proper puzzle system. Puzzles will be hard coded,
 but a hand and card playing system would really help sell the effect.

To understand how these systems should work, it would greatly help to have 
the game's dialogue already, so my idea for today is to write all of it. 

Every conversation, every environmental bubble, every bit of text that I can
think of.

Immediately this runs into limitations of the DialogueManager plugin. This plugin
has very good integration with gdscript. You can pass objects to DialogueManager,
then call functions on those objects from dialogue trees. The intended use case
for this is either checking if something is true or false before displaying
a dialogue line or response option, or doing something in code when a dialogue
line appears.

The weakness in this design is fairly subtle, and not something I can fix easily.
The thing is, I want to display a "card." A card is information that appears on
a response. Generating the card involves running code when a response appears.
In the current architecture, code can only run with a dialogue line.

The last time I tried to make my own dialogue system, I ran into the same limitation.
It turns out the solution, in the long term, is to not distinguish between
dialogue lines and responses. A "response" is just an unlabeled edge to another
dialogue line, containing the response text, which then has one edge to the next dialogue line, which
actually displays on screen when the response is selected. The "response" is characterized by a dialogue line having only one outward edge and coming after a non-response, and is otherwise equal in structure to a regular dialogue line. This is also the secret sauce that makes multiplayer dialogue possible. 

This kind of refactor is out of budget for this project, but it would make my
cards more than possible. Maybe I can achieve a similar effect for the
conversations that need it?

All I really need for this game is to attach card data to dialogue responses.
Here is an example conversation of the tool cabinet.

```dialogue
~ start
Tool Cabinet: A cabinet with jumper cables, a repair kit, and drained car battery.
 #Encode sell card into a response to read it out later.
 - Take jumper cables.
	$> shop?.sell("ToolCabinet", "Yeti", "JumperCables", 0)
	Tool Cabinet: You take the jumper cables.
 - Take repair kit.
	$> shop?.sell("ToolCabinet", "Yeti", "RepairKit", 0)
	Tool Cabinet: You take the jumper cables.
 - Take drained car battery.
	$> shop?.sell("ToolCabinet", "Yeti", "CarBatteryDrained", 0)
	Tool Cabinet: You take the jumper cables.
~ END
```

Ideally, the responses (written ` - ...`) automatically understand to show a
card of the item being sold, and not to display if the item is not available.

In gdscript, a response `r` under a dialogue resource `dialogue_resource` can
be queried like so: `(await dialogue_resource.get_next_dialogue_line(r.next_id))`.
This triggers the mutations under that response.

`$> shop?.sell("ToolCabinet", "Yeti", "CarBatteryDrained", 0)` is a mutation.
Triggering it with a valid `shop` object added to the "extra game states" of
the dialogue parser will call the "sell" method.

If I then, elsewhere, give the shop a "mode", which can be either DRY or
NORMAL, and make the methods on the shop object change their behavior depending
on the mode. If DRY, the sell method will emit a signal when it is done
containing data about how the sell would go if it were in NORMAL mode. If
NORMAL, the sell will actually go through.

Then, when loading responses, I set the shop's mode, and all mode users, to
DRY mode, and set their mode back to NORMAL mode once all responses have been
checked.

The total effect is I am "moving" the mutations from the dialogue lines below
each response into each response, testing them for card data, and then putting
them back.

This way, mutators can also remember the context that caused them, allowing me
to detect later if there are duplicate mutations where I don't want them.

This is a hack fix. I would at least need to modify the DialogueManager plugin
to work like I described earlier, if not replace it completely, to accomodate
larger projects. But what it does do is it makes it a lot easier to write
dialogue, which if I recall correctly is the goal for today.

## Creative Process
After this, I'm running into artistic limitations. After a few hours of work,
I'm not happy with my writing output in terms of quality. I remember specifically
having a strong idea of how a conversation tree with the radio in the basemenet
is supposed to go. 

I was driving home from tutoring when I had the idea. Yeti calls into a radio
show and the host tells him that nobody is stopping him from leaving his house,
which makes up the central "conflict" of the game. When I was in the car, I
was in total flow state. I was speaking the conversation to myself while driving,
and could just tell what line came next. 

Writing it now, I can't do that. I guess I forgot at some point about the exact
details of that experience.

I can't write while driving, but that's when most of my thoughts flow. Later
today, I have a decently long drive for a doctor's appointment, so I can exercise
catching the thoughts and see how that goes.

It's not like these primordial artistic impulses are perfect, either. I have
had the privelege of writing, composing, drawing, and modeling before in a
sense of flow, but that doesn't necessarily make the output good or good at
communicating an intentional message.

While I spend a lot of time trying to escape my "analytic" frame of mind:
diagnost a problem, fix it, find a new problem, that's also needed to edit and
refine. 

## Results
I am happy with my draft for the radio conversation, which was giving me trouble
earlier:

```dialogue
~ start
Radio: Static whizzes in and out around snippets of music. => _0_static

~ _0_static
Radio: ...
 - (Keep listening) [if story?.radio_static < 5]
	$> story?.update("radio_static", story?.radio_static + 1)
	Radio: ... => _0_static
 - (Keep listening) [if story?.radio_static >= 5]
	Radio: Something intelligible unfolds on top of the static. => _1_show
 - (Leave) => END

~ _1_show
DJ Jan: "Woah woah woah! What time is it? Where's the traffic? What's the weather? 
	If you came here for any of the above, go away! Cuz I'm interested in one thing and one thing only. 
	You! Call in for a chance for some cheap crap you could have gotten at the corner store.
	We have quizzes against other callers. Hot takes of the day. Every week every Monday. 8:30 to 9 PM."
DJ Jan: "Be warned! Be warned! I have dominion over the playlist too.
	If nobody has anything to say, I'm going to get loud! Let's see who's on the line..."
 - (Call in) => _2_call
 - (Don't call in) => _2_nocall

~ _2_call
DJ Jan: "What's this? The phone's ringing? That never happens- I mean, anyway, let's see who it is!"
 - "Uh, hi. My name is Yeti." => _3_mynameis

~ _2_nocall

~ _3_mynameis
DJ Jan: "Oh hey Yeti. Welcome back. What's up?"
Tutorial: Text in quotes is spoken out loud. Text not in quotes is internal to you. => _4_mynameis

~ _4_mynameis
DJ Jan: "Alright, big guy, what's the updates. What's the musings. What are your thoughts on policy 234687-C?"
 - I know him?
	Radio: As far as you know, you are the only person who has ever called in. You have never met DJ Jan. But DJ Jan knows you.
	 - What does he know about me?
		Radio: Over the course of many short calls, he knows a lot. The DJ Jan Half Hour has been running for two months, and will be shut down soon due to low interest. => _4_mynameis
	 - I understand. => _4_mynameis
 - "I'm studying math."
	DJ Jan: "Still? Does that make you any money? Seriously, does that make you any money? I'd like to know."
	 - "No."
		DJ Jan: "You should try that job search again, man. I would never complain about the big leagues of radio hosting, but I look at listings myself every once in a while." => _4_mynameis
 - "I'm cleaning up my home." => _5_cleaning
 - "I feel trapped." => _5_trapped

~ _5_cleaning
# come back after filling out the other repair tasks
DJ Jan: "If my name isn't DJ January Joe-" a sound effect completes the title, "-[i]This[/i] is some big news. How is that going?"
 - "I fixed my cabinet." [if story?.cabinet_fixed /] => _6_cabinet
 - "I organized the charcoal." [if world and !world.has("Charcoal") /] => _6_charcoal_fixed
 - "I took out the trash." [if world and !world.has("Trash")] => _6_trash_fixed
 - "I fixed the leak." [if story?.leak_fixed /] => _6_leak_fixed
 - "Not well.. This place is still a mess." => _6_nothing_fixed

~ _5_trapped
DJ Jan: "In what regard? Regardless of the blizzard. You could probably just walk through that. And don't you have that 4 wheel drive ride?"
 - "I need to do more math." => _6_trapped
 - "I can't hold a job." => _6_trapped
 - "I feel like I can't leave my cave." => _6_trapped

~ _6_trapped
DJ Jan: "Trapped. Trapped! He say. Must be pretty isolating on the tippy top of that cold cold mountain."
DJ Jan: "When I was fresh out of college, I lived in my uncle's garage. Now some of you may be listening wondering: DJ, this sounds sweet! No! My rent was sky high! I didn't have official papers for the lease either, I didn't know what to do."
DJ Jan: "So I stopped paying. And I found a new place. And I left. It was hard, I had to stay at a friend's place until they weren't so friendly. Then it happened again."
DJ Jan: "But as much as I felt cornered, I new the world would be my oyster if I kept fighting. Each new year, I prayed and resolved to solve all problems. I would never say I was trapped. Never admit defeat, not once."
Radio: He continues to ramble aimlessly. The last time you called, DJ January Joe was almost brought to the point of tears, basically by just talking to himself about his failing show. He's putting on a strong face. For you. A kind of act which he calls:
DJ Jan: "...Commendable. Yeti. Brother. Nobody is stopping you. You can come back whenever you want."
 - Hang up. => END
 - I don't want to hang up.
	Radio: You hang up. => END

~ _6_cabinet
DJ Jan: "A broken cabinet? I didn't even know about that. Good work though." => _4_mynameis

~ _6_charcoal_fixed
DJ Jan: "Charcoal? For drawing? I would hate to shake hands with [i]this[/i] guy."
Radio: DJ Jan takes an awkward pause to look for a sound effect before giving up.
DJ Jan: "But uh, that's nice, I guess." => _4_mynameis

~ _6_trash_fixed
DJ Jan: "People with trash bags in their house have got to fix themselves. No other way around it. Downright commendable, good friend. Now remember not to let it happen again." => _4_mynameis

~ _6_leak_fixed
DJ Jan: "A leak in the cieling? I didn't even know about that. Good work though." => _4_mynameis

~ _6_nothing_fixed
DJ Jan: "Cleaning is tough sometimes. Doesn't have to happen all in one day, you know?" => _4_mynameis

=> END
```

The conversation filters the player towards Yeti's internal crisis about feeling
"trapped" in his cave. Note that this is the only way the conversation can `END`
after a call has been initiated.

It did take a long time to write, though. I stayed up too late again. I'm still treating it too much like
programming, and that's slowing me down a lot, not to mention impeding the flow part of the creative process. Maybe this is because, aesthetically and ergonomically, the act
of writing a dialogue tree in DialogueManager's format is very similar to
writing code. That's definitely something to take into considering if I'm planning
on attacking custom systems again sometime in the future.

Particularly, the problem of creating and copying labels, the `~ ...` lines which
mark points of interest in the conversation. My writing style necessarily employs
many of these labels, and the slow process of copying them around and mental
bandwidth of thinking about them makes things difficult. My naming scheme of
putting a number at the beginning of each label helps. The number indicates the
"depth" of each label: dialogue at depth 1 points to dialogue at depth 2. So at any given point I only have to worry about labels from one depth level. This helps avoid naming conflicts and reduces the
amount I have to keep in my memory to write. Even then, and even with DialogueManager's
decent autocomplete functionalities, I find myself manually scrolling to
rememeber what certain labels are often, and copying labels from place to place.
Maybe these are just bad habits of the hands, but I feel like this format
could be simplified and improved.

There is still a lot of dialogue that needs to be written:
 - The interactions for throwing trash in the dumpster
 - The interactions for repairing the leak in the ceiling with sealant.
 - The puzzles!

I'd say I wrote about a 3rd of the game's dialogue over 4 hours of work.

Additionally, approaching things writing-first means that all my tasks describing
the implementation of a specific interaction in the game from earlier, such as "Tool cabinet has uncharged
battery which can be charged by the exercise bike," now split into separate
tasks for writing, modeling, and wiring things up in the editor. Suddenly, my
already heavy, but possibly manageable, 15 task list, looks more like 40 to 60
individual jobs, each of which could take hours.

This is starting to remind me too much of my earlier game development projects:
Make a todo list, accidentally unroll an "infinite problem" from one of the todo
list items, lose 2 years of my life. It seems ridiculous from the above numbers,
but who knows what technical issues are hiding in the unfinished integrations
with the dialogue and inventory and all that. I don't want that to happen.

And all this for fairly humble results. The gameplay is nothing to write home
about. They're all basically dialogue tree navigation and item puzzles, with a
de-emphasis on the puzzles. Could I achieve more with less? Is it time to roll
out the agent swarm?

I'm too tired to think critically about this tonight. Hopefully I come up with
a plan tomorrow.

# Puzzles
My plan so far is to finish the dialogue, then fit the remaining systems to the
needs of that. I've been hard-coding the math puzzles as dialogue trees. It's
going ok.

```dialogue
~ start
Drawings on the Cave Wall: s0
 - Apply Successor

$> math?.reward("Yeti", ["Successor Nonzero"])
Drawings on the Cave Wall: 1
=> END
```

The idea is that player will have "cards". For math problems, the regular
"list" of responses is hidden. They can play cards in exchange for "inspiration"
points. If the card corresponds to a valid response, that response will be chosen.

Inspiration will be recovered over time. There are other dialogue trees which
progress time artificially, but time will also progress on its own. Completing
a problem replenishes inspiration and unlocks new cards.

This is a little different than my original design. For one, it's a lot more
punishing. The stakes are much higher because you can simply play wrong cards,
and it costs as much as playing a correct card. It's also easier to add organic
elements via the card management since the proof system is a little...

```
~ start
Drawings on the Cave Wall: 6 + 3
 - Induction (Successor substitution) => _1_5_0
 - Successor Substitution

#~ _stage_successors_additions
~ _1_1_0
Drawings on the Cave Wall: s5 + s2
 - Induction (Successor substitution) => _1_6_0
 - Successor Substitution 
 - Addition (Branch 1) => _1_1_1

~ _1_2_0
Drawings on the Cave Wall: ss4 + ss1
 - Induction (Successor substitution) => _1_6_0
 - Successor Substitution 
 - Addition (Branch 1) => _1_2_1
 - Induction (Addition (Branch 1)) => _1_2_2

~ _1_3_0
Drawings on the Cave Wall: sss3 + sss0
 - Induction (Successor substitution) => _1_6_0
 - Successor Substitution 
 - Addition (Branch 1) => _1_3_1
 - Induction (Addition (Branch 1)) => _1_3_3

~ _1_4_0
Drawings on the Cave Wall: ssss2 + sss0
 - Induction (Successor substitution) => _1_6_0
 - Successor Substitution 
 - Addition (Branch 1) => _1_4_1
 - Induction (Addition (Branch 1)) => _1_4_3

~ _1_5_0
Drawings on the Cave Wall: sssss1 + sss0
 - Successor Substitution 
 - Addition (Branch 1) => _1_5_1
 - Induction (Addition (Branch 1)) => _1_5_3

~ _1_6_0
Drawings on the Cave Wall: ssssss0 + sss0
 - Addition (Branch 1) => _1_6_1
 - Induction (Addition (Branch 1)) => _1_6_3

~ _1_1_1
Drawings on the Cave Wall: s(s5 + 2)
 - Induction (Successor substitution) => _1_6_1
 - Successor Substitution 

~ _1_2_1
Drawings on the Cave Wall: s(ss4 + s1)
 - Induction (Successor substitution) => _1_6_1
 - Successor Substitution 
 - Addition (Branch 1) => _1_2_2

~ _1_3_1
Drawings on the Cave Wall: s(sss3 + ss0)
 - Induction (Successor substitution) => _1_6_1
 - Successor Substitution 
 - Addition (Branch 1) => _1_3_2
 - Induction (Addition (Branch 1)) => _1_3_3

~ _1_4_1
Drawings on the Cave Wall: s(ssss2 + ss0)
 - Induction (Successor substitution) => _1_6_1
 - Successor Substitution 
 - Addition (Branch 1) => _1_4_2
 - Induction (Addition (Branch 1)) => _1_4_3

~ _1_5_1
Drawings on the Cave Wall: s(sssss1 + ss0)
 - Successor Substitution 
 - Addition (Branch 1) => _1_5_2
 - Induction (Addition (Branch 1)) => _1_5_3

~ _1_6_1
Drawings on the Cave Wall: s(ssssss0 + ss0)
 - Addition (Branch 1) => _1_6_2
 - Induction (Addition (Branch 1)) => _1_6_3

~ _1_2_2
Drawings on the Cave Wall: ss(ss4 + 1)
 - Induction (Successor substitution) => _1_6_2
 - Successor Substitution 

~ _1_3_2
Drawings on the Cave Wall: ss(sss3 + s0)
 - Induction (Successor substitution) => _1_6_2
 - Successor Substitution 
 - Addition (Branch 1) => _1_3_3

~ _1_4_2
Drawings on the Cave Wall: ss(ssss2 + s0)
 - Induction (Successor substitution) => _1_6_2
 - Successor Substitution 
 - Addition (Branch 1) => _1_4_3

~ _1_5_2
Drawings on the Cave Wall: ss(ssss1 + s0)
 - Successor Substitution 
 - Addition (Branch 1) => _1_5_3

~ _1_6_2
Drawings on the Cave Wall: ss(ssssss0 + s0)
 - Addition (Branch 1) => _1_6_3

~ _1_3_3
Drawings on the Cave Wall: sss(sss3 + 0)
 - Induction (Successor substitution) => _1_6_3
 - Successor Substitution 
 - Addition (Branch 2)

~ _1_4_3
Drawings on the Cave Wall: sss(ssss2 + 0)
 - Induction (Successor substitution) => _1_6_3
 - Successor Substitution 
 - Addition (Branch 2) => _2_2

~ _1_5_3
Drawings on the Cave Wall: sss(ssss1 + 0)
 - Successor Substitution 
 - Addition (Branch 2) => _2_1

~ _1_6_3
Drawings on the Cave Wall: sss(ssssss0 + 0)
 - Addition (Branch 2) => _2_0

# _stage_number
~ _2_0
Drawings on the Cave Wall: sssssssss0
 - Apply Successor
 - Induction (Apply Successor) => _2_9

~ _2_1
Drawings on the Cave Wall: ssssssss1
 - Apply Successor
 - Induction (Apply Successor) => _2_9

~ _2_2
Drawings on the Cave Wall: sssssss2
 - Apply Successor
 - Induction (Apply Successor) => _2_9

~ _2_3
Drawings on the Cave Wall: ssssss3
 - Apply Successor
 - Induction (Apply Successor) => _2_9

~ _2_4
Drawings on the Cave Wall: sssss4
 - Apply Successor
 - Induction (Apply Successor) => _2_9

~ _2_5
Drawings on the Cave Wall: ssss5
 - Apply Successor
 - Induction (Apply Successor) => _2_9

~ _2_6
Drawings on the Cave Wall: sss6
 - Apply Successor
 - Induction (Apply Successor) => _2_9

~ _2_7
Drawings on the Cave Wall: ss7
 - Apply Successor
 - Induction (Apply Successor) => _2_9

~ _2_8
Drawings on the Cave Wall: s8
 - Apply Successor

~ _2_9
$> math?.reward("Yeti", [], 2)
Drawings on the Cave Wall: 9

=> END
```

...static. Above is a fully hard-coded puzzle for "6 + 3". It took about 30
minutes to type out. As things are looking now, this might not even be the
deepest problem in the game. I'm currently, tediously, typing out "x + 2 = 5",
which is similar in structure to 6 + 3, but uses the additional "Balance" card.

One big weakness of this system is, because it isn't dynamic, I can't really
have the game explain, on the spot, why a card cannot be applied. The cards and
their acceptable use cases just have to be explained very well. I could smooth
this over by having Yeti chime in with something like "This doesn't feel right"
for both incorrect and arbitrarily excluded cards, I could also include an
explanation that sometimes Yeti doesn't want to use a card for "no good reason,"
but these are still hacks.

Another weakness is that this approach is not, and likely will never be, exhaustive.
For example, I made a compromise that I would not allow the player to apply
techniques that go backwards. In "6 + 3":

```dialogue
~ _2_2
Drawings on the Cave Wall: sssssss2
 - Apply Successor
 - Induction (Apply Successor) => _2_9

# Technically, the player should be able to apply "Substitute Successor" here
to get sssssss2, but that's literally the previous step, so it's not included.
~ _2_3
Drawings on the Cave Wall: ssssss3
 - Apply Successor
 - Induction (Apply Successor) => _2_9
```

The raw magesty of "x + 2 = 5" is truly too great (over 400 lines of wrought branches), so I will not include it here.

I ended up with fewer puzzles than intended, but that caps off the dialogue
writing, and there's about as much puzzle content as dialogue content in the
game, so it does feel balanced this way. The main reason for narrowing the puzzles is that,
in this manual system, introducing a new card requires revising all the previous
puzzles and making them more complicated, and sometimes orders of magnitude
longer in dialogue manager script. For example, I really want to reward the
player with a "Mastery: Addition" card that instantly solves addition problems
on numbers. That "on numbers" part is *load bearing*. If I allowed anything else,
I'd have to add hundreds of opportunities to use mastery throughout the existing
puzzles. Since it only works on numbers, I only need to add it generally to the
beginning of addition problems.

The primary strength of this approach is that it avoids the need for dialogue
cards, which means I don't have to setup any custom execution context around
the dialogue system like I proposed earlier, this will greatly reduce the 
complexity of the codebase in the long run. The math system will own its cards,
and there will be no general "card preview" idea in the dialogue system.

## Regathering requirements
Now that all the dialogue is done, I can make a new todo based on the assets
referenced by the dialogue and math puzzles.
 - Bucket Leak Animation
 - Rubber Sealant
 - Car
 - Car Hood Open Animation and sfx
 - Car Hood Close Animation and sfx
 - Car Door Open Animation and sfx
 - Car Door Close Animation and sfx
 - Car Engine on sfx
 - Car Engine off sfx
 - Car Game Over Animation and sfx
 - Game Over music
 - Car Battery
 - Jumper Cables
 - Story system
 - World system
 - Inventory system
 - Dumpster
 - Dumpster Side Door Open Animation
 - Dumpster Side Door Close Animation
 - Dumpster Side Door Break Animation
 - North forest area
 - North forest music
 - North forest footstep sfx
 - North forest wind
 - Exercise Bike
 - Exercise Bike Charge Animation
 - Kitchen
 - Repair Kit
 - Kitchen Repair Cabinet Animation
 - Radio
 - Radio static sfx
 - Radio dj sfx
 - Card UI
 - Reward UI
 - Inspiration/time system
 - Specialized math dialogue
 - Math dialogue assigned to objects in the world
 - Card playing mapped to math dialogue responses
 - Back button for math problems
 - Premature exit when no cards can be played
 - Dialogue that doesn't match any cards appears as normal responses
 - Unimplemented areas cause popup on door

Even with more moderate technical requirements, this full list is a little heaftier than the last one. I have the whole day tomorrow to work on this. I think
it would be smart to leave the math systems for later, since the game is 
technically playable without them.

Let's see if I can get a very rough draft of the North Forest, with a well 
implemented car conversation. That requires the ability to give the player items,
as well as manipulate the story state, which could be done artificially through
the dev console without having to implement the exercise bike and tool cabinet
as well.

# Reactive Dialogue
Currently, dialogue exists in the game, but it doesn't interact with the
game in a meaningful way. My goal today is to implement the car conversation,
a late game encounter where the player has to provide a charged car battery
and jumper cables to power on their car and leave, beating the game.

Setting up the "NorthForest" area took a surprisingly long amount of time. For
all the work I put into automation for setting up levels, doing it right is still
tedious. Particularly, since dialogue is going to trigger animations, managing
the animation actions and making sure they were preserved between Blender and
Godot was difficult. Mostly, my custom systems added unnecessary complexity and
confusion to this process. For future projects, I will consider level editing to
be a first-class feature, and go hunting for out of the box solutions before
trying my own.

![North Forest Demo Screenshot](media/NorthForestAlpha.png)

> I really hope I have time for some weather effects later, because for the time being I am very unhappy with this.

The idea with my "world" system from earlier is that it would query a group of
AnimationTree nodes. AnimationTrees are nodes that control animations in Godot.
The world system would trigger animations based on events emitted from dialogue.
However, my assumptions about how this would look were wrong, and I did have to
make some changes. First, I assumed that, by nature of the animations being
event driven, they would all be "one shot" animations. 

AnimationTrees have a variety of modes for how they control animations. The one
I am most familiar with is AnimationNodeBlendTree. AnimationNodeBlendTrees have
within them multiple options for how to produce animations, but I mostly use
"one shot" and "transition" nodes. I wrote out all my dialogue in a way that
sort of assumed I would be using mostly one shot nodes, but I ended up using mostly transition
nodes, and had to change the dialogue as a result.

```dialogue
# used to say "world?.start_sequence(...), referring to a one shot node"
$> world?.set_transition("Dumpster", "BodyState", "Close")
```

The story is relatively simple. In Godot, you can override the "main getter" of
an object or "main setter" by overriding the `_get` and `_set` methods of the 
base Object class. I've used this trick before to make "tolerant" story
state systems. Such that if the dialogue system asks for a variable that hasn't
been defined yet, the custom getter will simply define that variable as zero,
then return zero.

```gdscript
func _get(key:StringName) -> Variant:
	if key in state:
		return state[key]
	else:
		state[key] = 0
		return 0
```

Minus serialization, that's basically the entire script. It looks janky, but
it's tried and tested from previous projects. 0 will evaluate to false if used
in an if statement.

The third system the dialogue relies on is the inventory. For that, we're going
shopping.

## Inventory store
First, I'm trying Swift Inventory by Blodyx.

After only about 15 minutes of setup, I have a minimal inventory screen where
I can click and drag items around. Nice!

No matter how I approach an inventory system, I'll have to do the integration
myself. That means making the systems that decide when the inventory is visible
on screen, and when items are added to and removed from the inventory. I'll also
of course have to do my own items.

I immediately got pretty in the weeds about writing code to manage this already
fairly well made inventory management system. I don't have a lot to say about it
because it's already covered all of its bases for my case. Then again, I'm not
pushing the inventory system to its limits like I am with DialogueManager. Even
then, it's tough to catch sometimes when I've spent too much time experimenting
with something. For example, for this project I wrote a supremely unnecessary
"remove item" function with the goal of preserving contiguity in this inventory
system specially designed to allow for discontiguity. After writing that out,
I got rid of it.

After writing some (simplified) script to connect the inventory addon to the rest of
the game, all the pieces are in place to test the dialogue I wrote this week.
And it's only.. 4pm! I spent the morning setting up the new level, and the
afternoon mostly procrastinating.

Let's quickly set up stubs for the inventory system, functions that are 
technically defined but don't do anything complicated, just to make sure
they hook up correctly.

## Error
Each new system: the story, the world, and the inventory, are objects in a
"d_system" group, which is collected by DialogueManagerManager, and passed to
DialogueManager when dialogue begins.

When a conversation asks for the "story" state, this error appears:

`Invalid type in function '_resolve_thing_property' in base 'Node (dialogue_manager.gd)'. Cannot convert argument 1 from int to Object.`

Somewhere along the line, the "story" object had become the integer 0.

This comes from a misunderstanding on my part of how the "extra game states"
feature of DialogueManager works. When DialogueManager encounters an alien
variable, like "story", it will go through the extra game states provided to it
and ask each one: "do you know who 'story' is?", and wait for a response.

If they do, DialogueManager will use their response as the value of "story".

What I did, was pass the story object as an extra game state, so DialogueManager
asks story, "do you know who 'story' is?" and story responds: "0".

When a conversation invokes `if story?.leak_fixed` or similar, DialogueManager
crashes out, because it accuses me of asking for the "leak_fixed" property of 0,
which has yet to be discovered. Cannot convert argument 1 from int to object.

This error throws a wrench in my group-based scheme of getting objects, though.
I was hoping that, by naming the story node "story", then passing it as an extra
game state object, DialogueManager would be able to resolve it, but it could not.
The easiest way to get around this is to replace my group-based reference in
DialogueManagerManager with a direct reference to an "extra game states" object,
which then has everything I need as named properties.

After a few less interesting road bumps, all systems are connected to the dialogue.

## Car
The reason I'm so interested in the Car conversation is that it's complicated!

It really tests that everything works together nicely. Because if there's a bug
in my code, and that bug could happen at any point in the game, it would probably
happen during the car conversation. The wiring for the AnimationTree, the flow
of the conversation, and the item puzzle are all a little unintuitive and weird,
so I'm basically hoping for things to go as wrong as possible.

Behold, the next error is the first today to escape DialogueManager and be
no-excuses, irrefutably, my fault:

`Invalid type in function 'Node(DialogueWorldSystem)::set_transition_single (Callable)'. Cannot convert argument 1 from Object to String.`

It comes from the world system, which isn't that complicated:

```gdscript
class_name DialogueWorldSystem extends Node

@export var animation_tree_group := &"m_anim_tree"

@export var time_system:InGameTimeSystem

func set_transition(group_selector:String, transition_selector:String, state_selector:String) -> void:
	select_animation_trees(group_selector, set_transition_single.bind(transition_selector, state_selector))

func shot(group_selector:String, shot_selector:String) -> void:
	select_animation_trees(group_selector, set_transition_single.bind(shot_selector, AnimationNodeOneShot.OneShotRequest.ONE_SHOT_REQUEST_FIRE))

func abort(group_selector:String, shot_selector:String) -> void:
	select_animation_trees(group_selector, set_transition_single.bind(shot_selector, AnimationNodeOneShot.OneShotRequest.ONE_SHOT_REQUEST_ABORT))

func select_animation_trees(group_selector:String, callable:Callable) -> void:
	for t in get_tree().get_nodes_in_group(animation_tree_group):
		if !(t is AnimationTree):
			continue
		if group_selector in t.name:
			callable.call(t)

func set_transition_single(transition_selector:String, state_selector:String, anim_tree:AnimationTree) -> void:
	if is_instance_valid(anim_tree):
		anim_tree.set("parameters/%s/transition_request" % [transition_selector], state_selector)

func set_shot_single(shot_selector:String, request:AnimationNodeOneShot.OneShotRequest, anim_tree:AnimationTree) -> void:
	if is_instance_valid(anim_tree):
		anim_tree.set("parameters/%s/request" % [shot_selector], request)

func pass_time(time:int):
	if time_system:
		time_system.pass_time(time)
	else:
		push_error("No in game time available.")
```

Even in only 35 lines of code, I managed to over engineer the crap out of this
bootleg animation controller. Godot has some fancy variable types in that like to walk around in a trenchcoat
and act like a functional programming language. This is the "Callable" type, and it sucks. It's possibly the least type safe feature in all of gdscript, and that is saying a lot. If you're doing something with Callables, you better have a better reason than this.

Callables are functions that are also objects. You can bind arguments to them to make new functions with.. fewer arguments. Bound arguments are passed.. after other arguments. So if you had a function`f(a, b, c)`, then made a callable `my_callable = f(a, b, c)`, then made a new callable with `my_callable.bind("x", "y")`, then called `my_callable.bind("x", "y").call("z")`, that would be equivalent (not really, but close enough) to calling `f("z", "x", "y")`.

It's not that I don't know this. I even chanted the mnemonic "bound arguments are passed after other arguments" to myself while writing the world system, and I still got it wrong. In the above code, I write a function that takes two strings, and a node, as arguments, then bind two strings, and pass a node. This causes a *runtime error* because calling that bound callable is equivalent to calling the original function on a node, followed by two strings. 

I wouldn't even say the design of callables is wrong for this. They're just in the wrong context. A language with stronger types and a good language server can tell you before runtime if you've made this mistake. I just didn't have a good enough reason to use callables in gdscript.

The second mistake is another one in the dialogue tree. A holdover from when I
wanted to do a custom execution context. Again, the idea of the custom execution
context is that dialogue responses would "look ahead" one line and execute the
code there with special DRY_RUN flags as to not disturb the game state, then
use that to make informed decisions. This is unnecessary, so I'm cutting it.

But, I wrote a lot of dialogue under the assumption that this is how the game
would work. So a lot of places where I would have written explicit conditional
checks instead have implicit checks, in the form of code that would report a
failure using the dry run system.

One example of this is the inventory.sell function. This function was going to
report a failure if the sale could not proceed, and block that branch off from
dialogue. Much like with the math puzzles, in absence of the system, I just have
to hard-code these conditions. Compared to the math puzzles, this is much less
tedious, and definitely easier than implementing the dry run system, so I don't mind.

The next issue was again with the inventory. I tried to wire up a command to
give the player items so I could bypass the car's item puzzle and test different
edge cases. As of writing, giving the player an item actually deletes all of
their items and prevents them from ever having items ever again, which is a
little different from the desireable behavior.








..

Hm. It took a while to untangle, because I thought I was accounting for this,
but there was some phenomena with the Swift Inventory system that I was
misunderstanding. 

The problem was the size of the inventory. I wanted the player's inventory to
grow as they gain items. This way the UI grows with a nice scroll bar (matching
the behavior of the dialogue UI) as the player unlocks more items. However,
the way I grew the inventory was by adding an item, seeing if that worked, then
adding slots if it didn't and adding the item again. I still don't understand
how the error codes from the "try_add" function in Swift Inventory works, but it
doesn't work how I thinks, because it doesn't work for this purpose. The solution
was simply to check the number of slots manually instead of relying on the logic
from that function. Here is the full working inventory system.

After that, I decided to actually make all the assets for the items in the
game, making 3d models for their appearances in the inventory, and making sure
they all work. Sure enough, some of them didn't. Specifically, Coal and Trash,
the two stackable items in the game, don't get added to the inventory correctly.

Technically, this is not relevant to the Car. So I'll put a pin in it for later.
The issues with the car are much more severe.

The first was a mistake in how I built the animation tree. I put all the car's
states under the same "transition" node. Transition nodes can only hold one 
state at a time. One thing that makes the car conversation complicated is that
the player can both have the door open and the hood open, or either closed, at
the same time, and the animation state should respect that. One transition node
can't handle this.

The solution is to introduce an "add2" node. The add2 node adds the poses of
2 animations together, in this case, 2 independent transition nodes, one for the
door and one for the hood of the car.

The second is another error with that stupid script with the callables. If I
wasn't so focused on getting the grammar for esoteric language features right,
I might have caught the animation thing more quickly. The typo is actually in
the code I pasted into this article earlier. The "shot" and "abort" functions
use the wrong callable as a base, the "transition_single" callable instead of
the "shot_single" callable, leading to yet another argument type mismatch. The
car conversation is complicated, so of course it uses both transitions and
one shots for various reasons, causing an error.

And with that, the car conversation is fully functional! And its only.. 7:30pm!
I still want to add weather and sound to the NorthForest area, but that's
definitely enough following along with the article for today.

Things I want to do today:
 - Make the inventory start off screen and "pop up" the first time it recieves
 an item.
 - Make the world system persist animation states through loading screens and
 reapply them when the map changes.
 - Find sounds for the NorthForest area.
 - Find a better way to attach sounds to animations. This is something I eventually
 want to do for multiple interactables in the game, and I'm still struggling with.

## Stop Right There You Criminal Scum!
Before I sat down to "lock in" and stay up until 12 or 2am mashing out features,
I ate dinner, and stretched because my neck and back are sore from lifting heavy things at my actual job. I think that these
tasks, while important for polish, are lower priority than getting the math
card system working. Here are other things that are bothering me:
 - Just generally the game needs more sounds and music.
 - Yeti's hair!!
 - Weather
 - There's a weird bug with the inventory UI where sometimes items appear too
 small.

That doesn't mean I won't get to this "extra" stuff first. I'm kind of avoiding the inclement
UI nightmare that I'm certain the math system is going to be. But doing anything else today
would be ill advised. I've been working for 10 hours. I'm going to be on a bus tomorrow for 8 hours. The car
works. It's easy to forget, but I rigged and animated that car just earlier today. And now it works fully in the game logic, too.  I think it's time to put this to bed.

# Maintenance
Everything needs maintenance. I woke up late today. My plan was to work for
a few hours and make some of those small fixes I mentioned earlier.

Unfortunately, I'm still here at 8pm. Half of the small things still not done.
It turned out that pretty much all of my assumptions about how the inventory
system worked were wrong, making it not as "nice" as it seemed at first, though
I still recommend trying SwiftInventory. A lot of unnecessary complexity for my game in particular
game from how opinioniated the addon is about item quantities, which are rarely
relevant in my game. In one case, a poor interface for quantity caused what
should have been a perfectly functional inventory resource to behave as if it
was completely immutable and immortal. 

I tried to fix Yeti's hair. I really do want it to have physics. The problem
*might* be something to do with the fact that his model is scaled poorly, which
is always something to look out for when making character assets. In Blender:
Press Ctrl+A then click Apply All Transforms before doing any animation work. I
locked myself out of this because I did animations that use bone positions on the
scaled model. Scaling the model after this causes Yeti's joints to dislocate.

Currently, the button that closes dialogue has gone kaput. 

So, stepping back a bit, what happened at a larger scale? Are all of these issues
unnatural or avoidable? In my life, no! All my projects are buggy, though in the moment, the bugs are because of preventable things that I feel like I could have dealt with by planning ahead. Maintenance is not the ideology of software
engineering that I was taught in school. Though I had to understand a lot about maintaining software to survive later elective courses, we mostly focused on studying features under the belief that they could be made without bugs if they were made diligently and patiently. Was I not patient enough?

After college, I got a job maintaining and repairing athletics fields at George
Mason University. One week into this job: everything needs maintenance. Everything
is treated as situations to endure more than problems to solve more permanently.
And I really like working here! I disagree, frankly, with the idea. Problems should
be analyzed in solved. But working outside and cleaning a drain understanding
how quickly its going to get messy again really tempers that.

I was adding features decently hastily to the project. Community addons with
much better than average, but still questionable, documentation, and which I
was not an expert in. Systems where I hadn't considered all the use cases those
systems would find in the final project. The sum effect of these changes is
just as bad as if random lines of code mutated behind my back. 

If I worked much, much more slowly, I probably could have avoided this. If that
was my explicit goal, I would do it like this:
 - zero/low dependencies. No engine. No addons. No tools that have anything less
 than a 600 page textbook written about them.
 - strong ecs. No node hierarchy. ECS is the architecture I am most familiar with
 and the world where I can most natively conceptualize features.
 - agents. I know agents are famous for making buggy software, but in my experience that
just happens when they get tasks that are too large. They really are pretty
consistent for small tasks. As long as you break things up and keep a strong
concept of your architecture in your head and on paper, they get good results.

But my goal is to code, and to make an rpg system, because I want to learn how.
I don't want it to take my whole life. I can't lock myself away for a decade to make it perfect. In fact, my friends are starting to ask
me to help with other things, so I have to wrap this up fast to avoid
multitasking. So I move quickly. And outside of certain extremes, everything
needs maintenance.

## Learning to Make an RPG
Today I fixed a bug where Yeti can move with WASD, even while in dialogue, which
I believe I mentioned before. 

My initial idea was to move the "Controller" component outside of the Avatar
scene. This is the component that turns inputs into motion, including WASD. 
After promoting it to a "system" in the main scene, I could access it more easily
from something like DialogueManagerManager and enable/disable it.

However, there were two issues with this approach. The first is that DMM didn't
have complete logic for deciding when Yeti was in or out of dialogue. It still
doesn't. A true RPG, in this context, would be multiplayer, but I did at least
upgrade the code to work in the singleplayer case.

The second issue is that this approach smelled a little too familiar to the
system that already existed for blocking into to the mouse panel when dialogue
was active. When DMM starts dialogue, it disables the mouse panel that lets the
user move with their mouse, and this mostly works properly. 

I deleted this. Since the mouse panel has to interface with the controller
component to move the avatar anyways, and we're going to disable the whole
controller, the mouse panel doesn't need its own logic. 

After that, I connected the DMM dialogue detection to the controller enabled
state, and the feature was done. 

What's interesting is that I was able to do this without going throught the
possibly expensive process of moving the controller system out of the avatar
scene. I wanted to do that, but I didn't have to, so I saved time by not doing
it. I did the absolute minimum change to make the feature work as expected.

When making such a complex system like an RPG, this style of work is important,
and differs from my usual over-engineered approach to things. 

## Reflection today
I didn't get my weather system, but the player does pause when dialogue opens.

The UI is generally a lot more solid after today. Also, a lot of the story that
I wrote earlier is fully realized, with the exception of sounds, which I think
I need a dedicated shift for. I've been relying heavily on Freesound for this
project. I don't have the energy right now, but it really pays off to do a 
minimal amount of mixing and mastering on those effects before adding them to
the game. I've only really done this for the Cave area so far, and its jarring
how much better than the other areas it sounds.

Two days of work:

Math system requirements:
 - Special math dialogue that is separate from normal dialogue
 - Deck of cards inventory that draws into player's hand.
 - Drawing animation.
 - Player can play a card, causing another card to be drawn, the played card's 
 inspiration to be spend, and the card's """"effect""""- the hard coded dialogue
 response, to be applied.
 - Playing animation.
 - If no response is available a bubble on Yeti's head states that the card had
 no effect.
 - Playing success and playing failed animations.
 - Math object that allows dialogue to refresh inspiration and unlock cards at
 scripted points. I chose this over automatically detecting when a puzzle was
 finished because it lets me add a message in the dialogue tree explaining more
 about the problem after its solved.
 - In game time. One minute of real time is 5 minutes in game. 
 - Inspiration recovers over time.
 - Sfx for moving a card, completing a puzzle. 
 - Yeti also has an animation for
 completing a puzzle, and for an invalid card, which can be played on his avatar.

Sfx/environmental day
 - All sfx listed earlier
 - Mastering pass. Balance levels across audio effects so that AudioStreamPlayers
 can be normalized. Check EQ and reverb make sense for environment without dynamic effects.
 - Find an addon to handle the weather stuff mostly for you.

I'm going to tackle the math system first.

# Card Shopping
First, we're again going shopping. There's a wealth of "card system" addons
for Godot. First, I'm going to try [Card3d](https://store.godotengine.org/asset/drsteele91/card3d/) by Tyson Decker.

I'll make a test scene in my project's math folder, and try to set up the UI
I'm imagining.

Card3d looks really promising. It has good structures and primitives. The challenge
is that it is exclusively 3d. In 3d, I can't layout UI elements like I normally
would in the rest of the game. My math tactic resources were made under the
assumption that a common "layout" script could load them: rendering their text
into the cards in 2d. I might be able to do this in 3d, but I'm not sure it will
work with text wrapping and so on. The canonical example with this addon is
Solitaire. In solitaire, card textures are hard coded and loaded from disk, then
stretched across whatever the card shape is. Doing this would require taking all my
math tactics, and manually making textures of them. Currently, the tactics are
just files with text.

This addon looks *really* solid, but I should see if there's a Control-based
solution that fits my project before committing to it.

Next on the chopping block is [Simple Cards](https://store.godotengine.org/asset/twdoor/simplecards/) by twodoor.

This one I'm much less confident about. You can't create card stacks in the
editor as far as I can tell, only through scripting. I'm not comfortable doing
UI layouts through scripting, so I wasn't able to get off the ground with this
one.

Next is [Deckbuilder Kit](https://store.godotengine.org/asset/bennytheheal/deckbuilder-kit/) by BennyTheHeal

After a bit of setup, it does work convincingly. I like that this addon is
specifically modeled after slay the spire. I think players will recognize the
similarities, even if it's just in how cards are manipulated and played.

However, it's a bit overcomplicated. Like Simple Cards, this addon is clearly
vibecoded. I know because I've vibecoded with Godot before. And it is a problem.

Vibecoded addons are typically partially or fully incompatible with the editor,
which is true for both of these. Agents know that they can't interface with the
editor, and since they build under the assumption that only agents will be used
to maintain their code, they never acknowledge the editor in their design.

They're also pretty over engineered. Deckbuilder Kit has its own resource management system.
Godot already has one of those? You can switch to a different one if it's a real
problem for you. But for me, a custom resource manager, just for your deckbuilder addon is unnecessary added friction.

Card3d also has an AI disclosure on its asset store page, but it sounds like
it was built by hand for Godot 3, then modified for Godot 4 using AI. I'm not
against the use of AI, I just think these other two addons used too much of it
and did a poor job of that.

If I'm working with Godot and agents in the future, I'll be sure to remain
conscious of the editor. 

While tedious, I think the right thing to do is to just shut up and make the card
textures manually so they work with Card3d, still the most promising of the 3.

## Losing myself again
If I had to say one thing that plagued this project, more than anything, it's
the temptation of automating tasks.

Automating tasks is good when you have the resources to automate tasks. I have
like, 3 days to finish this project. 

But, making the textures by hand just *seemed* wrong. I mean, Godot can write
images in the editor using tool scripts. I know this. 

90 minutes later:

```gdscript
@tool
extends Node

@export var card_size:Vector2i = Vector2i(300, 400)
@export_dir var source_dirs:Array[String]
@export var extensions:Array[String]
@export var mount:Container
@export var subviewport_container:Container
@export var subviewport:SubViewport
@export var tactic_back:Control
@export var attribute_back:Control
@export_dir var save_dir:String

@export var layout:PackedScene

@export_tool_button("Go", "TextureButton") var go := (func ():
	_go()
)

func _go():
	for c in mount.get_children():
		if c.name.begins_with("generated_"):
			c.queue_free()
		else:
			c.set("custom_minimum_size", card_size)
			c.set("custom_maximum_size", card_size)
	
	var mapping:Dictionary[Resource, Control]
	for d in source_dirs:
		var da := DirAccess.open(d)
		for f in da.get_files():
			for e in extensions:
				if f.ends_with(e):
					var r = ResourceLoader.load(d.path_join(f))
					var i := layout.instantiate(PackedScene.GEN_EDIT_STATE_INSTANCE)
					i.r = r
					i.setup()
					i.custom_minimum_size = card_size
					i.custom_maximum_size = card_size
					mount.add_child(i)
					i.owner = get_tree().edited_scene_root
					i.name = "generated_" + f.split(".", true)[0]
					mapping[r] = i
	
	var side_length := ceili(mount.get_child_count() / (sqrt(mount.get_child_count())))
	var flow_card_size := card_size + Vector2i(4, 4)
	subviewport_container.size = (flow_card_size) * side_length
	
	await get_tree().process_frame
	
	var img := subviewport.get_texture().get_image()
	img.convert(Image.FORMAT_RGBA8)
	
	print("saving generated image")
	var full_path := save_dir.path_join("card_atlas.png")
	img.save_png(full_path)
	
	for r in mapping:
		var t := (r as MathTactic)
		var a := (r as MathTacticAttribute)
		if t:
			t.texture_back = _select_frame(full_path, tactic_back.get_index(), flow_card_size)
			t.texture_front = _select_frame(full_path, mapping[r].get_index(), flow_card_size)
			ResourceSaver.save(t, r.resource_path)
		elif a:
			a.texture_back = _select_frame(full_path, attribute_back.get_index(), flow_card_size)
			a.texture_front = _select_frame(full_path, mapping[r].get_index(), flow_card_size)
			ResourceSaver.save(a, r.resource_path)

func _select_frame(atlas_path:String, i:int, flow_size:Vector2i) -> AtlasTexture:
	var tex := AtlasTexture.new()
	tex.atlas = load(atlas_path)
	
	var size := tex.atlas.get_size()
	var grid_size := Vector2i(size / Vector2(flow_size))
	var grid_pos := Vector2i(i % grid_size.x, floori(i / float(grid_size.x)))
	
	tex.region = Rect2(grid_pos * flow_size, flow_size)
	
	return tex
```

and:

```gdscript
@tool extends Control

@export var r:Resource

@export var cost:Label
@export var cost_panel:Panel
@export var mnemonic:Label
@export var title:Label
@export var description:Label
@export var attributes:Container
@export var type:Label

#@export var subviewport:SubViewport
#@export_dir var save_dir := "res://math/generated"

func setup():
	var attribute_label_properties := LabelSettings.new()
	attribute_label_properties.font_size = 36
	
	if r is MathTactic:
		type.text = "Tactic"
		cost.text = str(r.cost)
		mnemonic.text = r.mnemonic
		title.text = r.name
		description.text = MathTactic.populate_description(r)
		for a in r.attributes:
			var a_label := Label.new()
			a_label.text = a.mnemonic
			a_label.label_settings = attribute_label_properties
			attributes.add_child(a_label)
	
	elif r is MathTacticAttribute:
		type.text = "Attribute"
		cost_panel.visible = false
		mnemonic.text = r.mnemonic
		title.text = r.name
		description.text = r.description

#func screenshot():
	#await get_tree().process_frame
	#var t := ""
	#if tactic:
		#t = tactic.name
	#elif attribute:
		#t = attribute.name
	#if t.is_empty():
		#push_error("Cannot produce screenshot from ", tactic, " or ", attribute)
		#return
	#
	#
	#var img := subviewport.get_texture().get_image()
	#img.convert(Image.FORMAT_RGBA8)
	#
	#
	#
	#print("saving generated image")
	#img.save_png(save_dir.path_join(t + ".png"))
```

The result of setting all these up is that I have 1 (1) button that automatically
renders all the textures for all the cards in the game, and automatically
associates those textures to all the card resources. Let's hope that doesn't cause any
issues.

![Card Atlas Generated Automatically](media/card_atlas.png)

Now that I have textures, I can basically copy the Card3d solitaire example
for generating cards using a quad mesh and said texture.

Here is the example code for making a card in solitaire:

```gdscript
extends CardNode3D
## A playing card for the demo: two pictures, back to back.

const SUITS: PackedStringArray = ["clubs", "diamonds", "hearts", "spades"]
const RANKS: PackedStringArray = ["A", "02", "03", "04", "05", "06", "07", "08", "09", "10", "J", "Q", "K"]

var rank: int  # 1 is the ace, 13 the king
var suit: int


func _init(card_suit: int, card_rank: int) -> void:
	suit = card_suit
	rank = card_rank
	name = "%s %s" % [SUITS[suit], RANKS[rank - 1]]
	_add_side("card_%s_%s" % [SUITS[suit], RANKS[rank - 1]], 0.0)
	_add_side("card_back", PI)


func is_red() -> bool:
	return suit == 1 or suit == 2


func _add_side(picture: String, angle: float) -> void:
	var material := StandardMaterial3D.new()
	material.albedo_texture = load("res://addons/card_3d/examples/cards/%s.svg" % picture)
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	material.roughness = 0.9
	material.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	var mesh := QuadMesh.new()
	mesh.size = size
	mesh.material = material
	var side := MeshInstance3D.new()
	side.mesh = mesh
	side.rotation.y = angle
	side.position = side.basis.z * 0.002
	add_child(side)
```

Instead of dynamically generating the suit and rank text, I already have all
data about my math tactics pre-baked. I just have to load the data, and render
the texture to the quad.

## Remote Debugging
It's taking me a while to get the cards to actually appear on screen. I'm using
Godot's remote debugger, which lets me inspect the game while it's running, to
see what's wrong.

![Yeti Debugging](media/yetidebugging.png)

This image shows me selecting one of the cards in the remote debugger. In the
game window, the card is invisible. But when I inspect the card in the remote
debugger, it's clear that the card both exists, and that it's meshes were
generated properly, because when I select the mesh, an orange outline in the
game window shows me its bounding box, and that bounding box has been sized
correctly.

I think the problem is inside my copy of the playing card example code, because
when I just use the example playing cards, they render fine.

The problem turned out to be backface culling. 3d surfaces have directions,
to save time the computer doesn't draw the surface from behind. The assumption
is that most shapes are solid, so no matter which angle you look at them, there
is always a surface looking back at you. 

I didn't understand the purpose of the "angle" argument in the example code, 
so I removed it in my code, but it's fairly simple. One side of the card is
rotated 180 degrees so the card has an appearance no matter which way you look
at it from. The back can even be different from the front.

After adding back the angle logic, the cards appear, but the textures render
incorrectly.

I don't think this is due to my automation script being bad, because I checked
the output textures in the editor earlier and they looked fine.

I added code to set the name of the card to match its tactic, and the name of
its sides as "Front" and "Back". This let me see in the remote debugger which
cards mapped to which tactics, so I could double check those textures.

Indeed, the texture data is correct. Breakpoint debugging also confirms this,
I manually checked the validity of the texture at every step of card creation.
Everything looks good until the game actually tries to draw one of the cards
I've made, then the remote debugger can no longer read the texture, and the
texture appears corrupted in-game.

After some research, I found this [thread](https://github.com/godotengine/godot-proposals/issues/1708)
on the Godot feature proposals GitHub. SpatialMaterials, the type of materials
used for 3d objects, do not support AtlasTextures, the specific kind of texture
my automation script was using to store cards. Lovely.

I guess that's technically a problem caused by the automation script. Anyway, the
hack fix is to change the material's texture offsets to emulate the behavior
of the "region" functionality of the atlas texture. Here is an example fix
by a user called tavurth from that forum:

```gdscript
func make_atlas_materials(
	mesh: Mesh,
	uv_position: Vector2,
	uv_scale: Vector2,
) -> Mesh:
	var to_set: StandardMaterial3D
	var to_return := mesh.duplicate(true)

	for idx in range(to_return.get_surface_count()):
		to_set = to_return.surface_get_material(idx).duplicate(true)

		to_set.albedo_texture = self.get_texture()
		to_set.set_cull_mode(BaseMaterial3D.CullMode.CULL_DISABLED)
		to_set.set_uv1_scale(Vector3(uv_scale.x, uv_scale.y, 1.0))
		to_set.set_uv1_offset(Vector3(uv_position.x, uv_position.y, 0.0))
		
		to_return.surface_set_material(idx, to_set)

	return to_return
```

That does seem to have solved it.

Unfortunately, I'm spending the majority of the day *not* making my card system.
Let's see if I can make some headway there.

## Copy and Paste
I was not making headway.

I think it had something to do with Controls and input layering. The way I
fixed it was really dumb.

Instead of writing my game logic from scratch, I instead copied the Card3d
"creature battle" example in its entirety, then modified it to match my needs.
I am about halfway through this process, and it's working remarkably well. The
greatest strength of this addon so far is its rich example set. SwiftInventory
and DialogueManager have this, too, but they're relatively easy to set up, so
I didn't need them. 

It took another hour and a half, but I have a working demo in its own scene.
The next struggle was connecting cards from my game into the UI, instead of
example cards.

## Your Task is to Make a Button
Another weakness of playing with addons is that you get to deal with integrating
them. My approach to implementing this game has been very group heavy, and this
has slowed me down and led to confusion. While groups are very solid on paper,
it's difficult to keep track of them in Godot.

90 minutes ago, I wanted to put my cards which I worked so hard on into the
Card3d UI. I tested that I could do this manually, but I wanted it to happen
systematically, from the player's inventory. A second inventory. Of cards.

So I extend the SwiftItemData class to make MathTacticSwiftItemData

```gdscript
@tool
class_name MathTacticSwiftItemData extends SwiftItemData

@export var tactic:MathTactic :
	set(new_tactic):
		if new_tactic == tactic:
			return
		
		if new_tactic:
			id = new_tactic.name
			display_name = new_tactic.name
			description = new_tactic.description
			icon = new_tactic.texture_front
			
			tags = []
			for a in new_tactic.attributes:
				if a and a.name:
					tags.append(a.name)
		else:
			id = "NewItem"
			display_name = "NewItem"
			description = "NewDescription"
			tags = []
		
		tactic = new_tactic
```

It accepts a math tactic resource, then automatically builds the SwiftItemData
around it. 

Earlier, to make the Tool Cabinet work, I made this SwiftItemLoot class, which
holds "initial" inventory data as a separate entity from current inventory data.
This distinction will be useful later when I do serialization.

```gdscript
class_name SwiftLoot extends Resource

@export var character:String
@export var inventory:SwiftInventory
````

Now that's some good, crispy gdscript. Only critique is that the class name
makes it sound like it's part of the SwiftInventory addon, when it is not. Oh
well.

After some struggle, I have Yeti's math loot, and a math inventory system
running parallel to the main inventory system. Yeti's math loot contains his
cards which will appear in his deck at the beginning of a math problem.

Now I need a way to trigger math dialogue to test if the cards actually go
through to the Card3D system and work as expected. After some deliberation, I
concluded that the most dogmatic way to approach this within my architecture is...
duplicating DialogueManagerManager. 

I modified the LimboConsole command for forcing dialogue to open to target
the *group* of DialogueManagerMangers instead of just one. Yuck. And wire
up a parallel DialogueManagerManager for math, or "MathDMM", to handle loading
math conversations separately from the main DialogueManagerManager. 

Originally, I imagined just one DMM would be able to handle both of these.
I know this because when I customized my node icons last week I gave DMM a
branching tree icon to indicate its role in making decisions. But it just isn't
quite good enough for that.

At a distance, this doesn't seem that bad.. Maybe it seems a little bad. On the ground, I had to take a
break to write just to make sure I was actually making any notable progress here.
Sometimes programming doesn't feel like anything. I felt like I was just typing
for that time, with no forward momentum on the project at all.

I did feel something, actually. Disgust! Why does my modified card logic script now contain
references to both SwiftItemStack and DialogueResource? That's a level of
close connection between these addons that's making me uncomfortable.

In web development, there's a joke that goes "Your task is to make a button."

That's the entire joke. Programming died from programmers failing to reproduce.

It's "funny" because when your task is to make a button, you know you're about
to spend the next day, week, or more making that button. You know it's going to
suck. You know you're going to be reading AI generated documentation on a tool
that hasn't been supported since.. AI, at 10pm one night trying to figure out
why the button isn't interactive in precisely the right way, only to realize the
only way to do things the way that you like is to rewrite a large chunk of an
already heavily abused proprietary internal codebase.

Let's not be dramatic, my code isn't that chaotic. But it feels pretty bad
right now: slowly unfolding all the issues just to get the cards connected. The
cards have been stubborn. I'm worried I won't finish them today.

The reason my system wasn't working:

I was running the card demo layout in an isolated scene. Then expecting the
integrations I wrote to access that scene without pointing them to it. The
result is nothing happening.

The solution, annoyingly, since Card3D is 3D, is to first isolate the layout
into a subviewport, then place that subviewport into the main game. It's going
to be decently difficult and take more time than I'd like.

In retrospect, while the other card addons didn't look as good on the surface,
I probably would have had a similar quality experience with them. I had to fish
through a lot of Card3D's code to get this stuff done. 

One bug that came up with this approach is that the loot is treated as empty,
even though it is not. The problem, found after breakpoint debugging, is in
this code in the SwiftInventory inventory system:

```gdscript
func _is_valid_address(address: int) -> bool:
	return address >= 0 and address < size
```

Twice now this very function has betrayed me. The first time I used SwiftLoot,
to fill the cabinet, I forgot to MANUALLY SET THE INVENTORY SIZE TO NOT BE 0,
which as far as I can tell can only be done through code, so that the inventory
will not invalidate all attempts to look anything up in its slots.

For the cabinet, I forced the resize elsewhere in the code, but now that two
users of SwiftLoot are experiencing the problem, I'll move it straight into
the resource.

Inventory size is an "export_storage" variable, meaning it can only be set from
code, but is serialized. So this approach works:

```gdscript
class_name SwiftLoot extends Resource

@export var character:String
@export var inventory:SwiftInventory : 
	set(new_inventory):
		if inventory == new_inventory:
			return
		
		
		var m := 0
		for i in new_inventory.inventory.keys():
			if i > m:
				m = i
		new_inventory.size  = m + 1
		
		inventory = new_inventory
```

I'm sorry SwiftLoot, I had to corrupt you with a setter. You were a good script,
until then.

Bafflingly, this does not solve the issue, nor does it break the ToolCabinet.
The above code is apparently a valid way to implement setting the inventory's
size, and debugging reveals that the size is being set properly, but the
system responsible for unpacking Yeti's cards is still throwing all of them
away somewhere.

Earlier, when I made MathTacticSwiftItemData, I forgot that I had to set the
max stack size of the item to a value other than one. SwiftInventory assumes,
by default, that all items have a max stack size of 1. Ok. Fine. I set the
stack size to 1000 for valid tactics and the inventory worked.

I spent the rest of the day on infinite small UI issues and similar. I tried
staying up late again to get ahead and didn't get anywhere. The cards are
technically connected to the dialogue system now, but the inspiration system,
proof solving system, and integration with the actual proofs I wrote are
still completely missing. Today I basically just made textures and a UI layout.

## Things I Take For Granted
Things that really slowed me down today:
 - Godot's UI system
 - My approach to groups

Godot's UI system is good in simple cases, but when it comes to more complex
input handling, it's *very* easy to lose the plot on where your mouse clicks are
going. Because everything can be interactive, it's very hard to narrow down
what is actually interacting with things. This is a problem similar in nature
to mutability, so I wonder if a similar approach to UI frameworks could be
powerful.

I don't think humanity has figured out UI frameworks as of yet. I've used a lot
and they all suck. I think Godot's system is somewhat well formed. There are some
modern HTML/CSS features that make it seem limited, but the editor's anchor/positioning
system is refined and smooth to use once you get used to it.

Then there's the way I abuse groups. I don't think I've explained clearly in
this article so far, but I approach Godot using an ECS mindset, and groups
stand in for the "systems".

This is really good for games where different parts of the game logic should
be responsible for validating, executing, and displaying certain actions. For
example, a card game. If doing one thing in your game is a sufficiently complex
interaction that it can be broken up into multiple logical units, the way to
connect those systems is with groups and `get_tree().call_group(...)`, then
when invoking call group, you pass identifying information about the caller, in
addition to whatever arguments you would normally put in the function.

This approach is resilient against changes in the shape of the node hierarchy,
changes in the count of nodes of individual types, multiplayer scaling, and
varying lifetimes. Since the call_group method is completely dynamic, it will
only ever be called on a valid node, and if you are careful about how you use it,
you can enforce expectations about the type of that node, too.

Where this approach fails is that it's completely asinine in practice. Groups
were not meant to be used this heavily. I lost multiple hours today to forgetting
to add nodes to groups, incorrectly naming groups, and passing arguments incorrectly
to call_group procedures.

I do want to think about games and game systems this way, but groups simply
are not a strong enough abstraction to provide that framework in a way that's
efficient for me as a developer. I should really try Bevy again some day.

## More Delays

So, how do I plan about this? At best, I have tomorrow and the day after to
work on this game to myself. The next weekend I might have obligations somewhere
else, then somewhere else the week after that, then I go back to work, then I
have another obligation... These weeks were my chance to get this project done, 
and it's behind schedule.

Basically, I need more time. I'm going to ask for the weekend back for myself
to finish up the game. Hopefully I can get the math system running tomorrow.

I think the more pressing concern is not letting this project dig into my
personal health. This is something that has happened more than once. Putting
aside a few more days is much more preferrable to feeling like I have to
stay up super late to "keep up."

Today I spent 2 hours trying to set up the inspiration system. It shouldn't be
that hard, but of course I thought it would be "elegant" to do it for the
inventory system. And that was 2 hours down the drain. Right now I'm trying to
figure out why I suddenly can't edit the player's inspiration score at all via
functions that appeared to work earlier.

Checklist for tomorrow:
 - Inspiration system
 - Math dialogue
 - Integration of cards with math dialogue
 - Popups for cards that can't be played
 - Popups for card attributes
 - Refilling inspiration on puzzle completion
 - Refilling inspiration over time

# Inspiration
After resting, I was able to debug the issue with inspiration pretty quickly,
but finding the source of the error did not help me.

SwiftInventory has yet another weirdness to it where, when it checks if two
items can stack, before referring to any predictable "stacking rule" system,
the item being stacked and the stack destination must match their *propertly list*.

Property list is an esoteric Godot feature that is not consistent enough for
expectations like "Object x should have property list y for its whole lifetime".
It mutates for basically no reason when you're not looking, and that's exactly
the issue here.

The bug was that I could remove inspiration, but not add inspiration. Removing
relied on SwiftItemQuery, which only needs to match the name of the target item,
while adding has this much more involved property list system.

Something, somewhere, is adding a property to the incoming inspiration stack that
the current inspiration stack doesn't have.

I could, in theory, fix this. But that doesn't change that this is a draconian
system for essentially storing an integer. It can be simplified, and while I'm
resisting writing this sentence, I know it's the right thing to do. 

```gdscript
class_name MathCharacterState extends Resource

@export var inspiration:int
@export var max_inspiration:int
@export var inventory:SwiftInventory
```

Now, I need to create a different version of DialogueInventorySystem to manage
instead these MathCharacterStates in a largely similar fashion.

This keeps the system working to my purposes while looking as similar to the old
inventory system as possible.

Here is the current overengineered mess driving the inventory system:

```gdscript
func get_inventory(character_selector:String) -> SwiftInventory:
	if character_selector in inventory_by_character:
		return inventory_by_character[character_selector]
	
	var result:SwiftLoot = dls.lookup_and_load(character_selector, loot_suffixes, loot_data, "SwiftLoot")
	if result:
		var new_inventory =  result.inventory.duplicate()
		if auto_create:
			inventory_by_character[character_selector] = new_inventory
		get_tree().call_group(group, &"_i_request_assign_inventory", character_selector, new_inventory)
		return new_inventory
	
	if auto_create:
		var new_inventory := SwiftInventory.new()
		inventory_by_character[character_selector] = new_inventory
		get_tree().call_group(group, &"_i_request_assign_inventory", character_selector, new_inventory)
		return new_inventory
	return null
```

I'm going to extract this to a new script that can be shared between both the
old inventory and the new math character state manager (DialogueMathSystem).

This ended up being a fairly involved change, but the result is MathCharacterState
is now used throughout the game and respected by the UI, and I have direct
control over those counts without having to respect the inventory system.

In future rpg systems, while an inventory is technically powerful enough to
provide a service like counting the player's inspiration, health, etc. It's
worth noting how a special system for each is advantageous here for the purposes
of maintenance. When something goes wrong with one of these things, there is
precisely one system that can be at fault, not some unintended quirk of one
system bleeding into the other. While I would have liked if SwiftInventory just
worked, that's a good lesson to take away from this in the future.

## Actually Making the Cards Do Something
It's time!!

Earlier, I changed the Blender tags on the imported objects holding math conversations
from "dialogue-1+1-..." to "math-1+1-...", this means the postimport script doesn't
recognize these objects as part of the regular dialogue system. This is intentional,
since the math system has a different behavior for how the player responds to 
dialogue lines, I wanted it to be fully separate from dialogue.

In fact, the double-DMM structure for driving the cards from earlier is also
part of this plan, since a separate DMM for math means that math conversations
can be loaded into their own DialogueManager bubble type UI, with separate
rules from the regular dialogue.

Step 1 is to make the postimport script actually do something with those "math-"
objects.

Here is the postimport code for detecting dialogue:
```gdscript
if tags.size() >= 2 and tags[0] == dialogue_func:
	print("found dialogue ", s)
	#print("adding ", dialogue_name_filter, " ", s, " with conversation ", conversation if conversation else "?")
	_blender_name_to_meta(s, {"d_conversation": tags[1]}, dialogue_group, 16, ~1)
```

"tags" is the node's name, separated into a list by "-", so "math-1+1" becomes
`["math", "1+1"]`. If I just copy the dialogue detector, and change some
variables around, I get:

```gdscript
if tags.size() >= 2 and tags[0] == math_func:
	print("found math ", s)
	_blender_name_to_meta(s, {"f_conversation": tags[1]}, math_dialogue_group, 16, ~1)
```

The "f_conversation" metadata tag is what InteractableSystem is going to be looking for when it tries
to load the conversation, so it's important that InteractableSystem recognizes this tag, too.

```gdscript
func _d_request_interaction(interactable:Node) -> void:
	if !is_instance_valid(interactable):
		push_error("Cannot start dialogue on nonexistent interactable")
		return
	
	
	if try_conversation(interactable): return
	if try_math(interactable): return
	if try_bubble(interactable): return
	if try_door(interactable): return

#generalized from try_conversation and try_door
#assumes "to" with methods "<lookup>() -> Resources | null" and "<request>() -> void" where request(lookup(with.get_meta(meta))) performs an effect in the ideal case.
func try_general(with:Node, to:Node, lookup:StringName, request:StringName, meta:StringName, with_group:StringName) -> bool:
	if !with.has_meta(meta):
		return false
	
	if !with.is_in_group(with_group):
		return false
	
	var general_name := str(with.get_meta(meta))
	var result = to.call(lookup, general_name)
	
	if result:
		to.call(request, result, with)
		return true
	
	return false

func try_conversation(with:Node) -> bool: return try_general(with, dmm, &"lookup_conversation", &"request_conversation", &"d_conversation", &"d_dialogue")
func try_math(with:Node) -> bool: return try_general(with, mdmm, &"lookup_conversation", &"request_conversation", &"f_conversation", &"f_dialogue")
func try_bubble(with:Node) -> bool: return try_general(with, bubble_manager, &"lookup_bubble", &"request_bubble", &"d_conversation", &"d_bubble")
func try_door(with:Node) -> bool: return try_general(with, door_manager, &"lookup_door", &"request_door", &"d_door", &"d_door")
```

"mdmm" is the math DMM. When try_math() detects metadata &"f_conversation" in the math_dialogue_group (&"f_dialogue"), it tells mdmm to open the conversation. The updated InteractableSystem is also a change I already made
earlier.

After reimporting the map, clicking on math objects in the world now opens
the card game!

![Working Card Game](media/yeticards.png)

I should really take more pictures, but I only take pictures when I'm proud.

Well, the cards still don't do anything. Next is to put up a UI for the math problems.

The dialogue bubble for math problems will have up to 2 responses visible
at any given time:
 - Commit
 - Leave

I really wanted to have an undo button, too, but I'm running out of time.

These buttons are currently already implemented in the card game UI. I just
want them to render as dialogue responses instead. If I simply loaded the
math conversation under a regular dialogue bubble, the responses would be
the complete set of valid moves, which I don't want to reveal to the player,
so I have to get rid of those too.

First, we have to create the valid options in the first place.

The math dialogue bubble passes its current dialogue line to the card UI,
then the card UI combines that with the list of tactics the player wants to
apply, and sends both to the math system.

Now the math system can check the tactics against the dialogue line's responses
to see if there's a match.

```gdscript
func _f_request_validate_turn(conversation:DialogueResource, character_selector:String, lane:Array[MathTactic], line:DialogueLine) -> void:
	var result := MathStepValidation.new()
	
	#check the player has enough inspiration to play this hand
	var inspiration := get_inspiration(character_selector)
	for i in lane.size():
		var t := lane[i]
		result.inspiration_cost += t.cost
		if result.inspiration_cost > inspiration:
			result.lane_overflow_index = i
			break
	
	
	#proof verification system :)
	if lane.is_empty():
		result.compatible_tactic = ""
	else:
		for r in line.responses:
			if r and r.text == lane[0].name:
				result.compatible_tactic = lane[0].name
				break
	
	if result.is_valid():
		change_inspiration(character_selector, -result.inspiration_cost)
		
	
	get_tree().call_group(card_ui_group, &"_f_notify_validation",conversation, character_selector, result)
```

Trusting that the dialogue tree is structured to mimic an exhaustive exploration
of every possible proof of the problem within the player's tactics, simply
asking the dialogue line for its responses suffices to verify the player's
proof.

The hard part was wiring all of this through the dialogue UI. I'm fairly 
invested in the idea of the math puzzles kind of looking like normal dialogue
trees. As you place cards into the active zone, what gets affected is the visible
repsonses in the dialogue panel on the right. The answers, baked into the dialogue
tree, are replaced by "Commit" and "Leave", or just "Leave" if there are no active
cards. "Commit" attempts to validate your move against the hard-coded proof,
and shows a bubble on Yeti's head if something goes wrong.

This did create some confusion. Since the "real" dialogue responses are still
relevant. They contain the valid steps, and one bug stopped me for 30 minutes
which was downstream of confusing the real responses with the fake ones.

After another half hour, math conversations are fully playable! The mechanic
of waiting for your inspiration to come back forces you to engage with the
rest of the game, too, which is cool.

I have more time today, so I think the move is to just polish and test a ton,
and make sure the core game is functional from start to finish before going
on to do a sound pass tomorrow.

Stuff I still want to do:
 - Show card attributes on hover
 - There's a bug with the inventory where the UI isn't showing up. Want to fix that.
 - Test the game end to end

## Polish
After testing, here's what came up:
 - There is no in-game way to get lumber, which is needed to repair the cabinet.
 - Math conversations don't reset properly between instances
 - There is no camera track for the finishing cutscene
 - There is no main menu or settings menu for audio and controls

I'm going to take a break to eat, then get to as many of these as I can. I'm
not too concerned about the main menu and settings, though the other 3 are
central to gameplay and might get difficult.

I was able to get to the first 2. In that time I found a layering issue with
the mouse and fixed that too. I also found an issue where the bucket leak
animation doesn't stop after you fix the leak. But honestly..

I'm super out of steam! It's 5pm. I missed an appointment because I was working
on the game too obsessively. I apologized. I can afford for tonight to not be another late
night, so that's it for today.

It's amazing how much of a leap in quality it was to just add the math system.
I also tweaked the character movement to feel more steady. Altogether the game
almost looks good. In between the main tasks I also sourced this really nice
fire sprite for the inspiration menu, and made a particle effect for when
inspiration appears and disappears. Some sound effects would really tie that
together.

![UI](media/yetiuifinal.png)

Tomorrow is sound.

# Perception
Today felt unproductive, but objectively I got a lot done. I spent 2 hours
making music that I haven't even added to the game yet, though I am happy with
the music.

As for the sound effects, I did a lot of
functional cleanup and testing, since adding sounds to the game required me
to check every little detail more closely. I also made a lot of small improvements
to the UI, which generally looks nicer now.

I don't have a lot of time to write because I have stuff to do today, and I
wasn't writing along as I worked like usual, but I am happy with my work
today and grateful for the holidays for putting a hard deadline on things!
I am released from my shackles.

What I do want to write down is a todo list.
 - Keep testing induction. It's jank.
 - Add the new music into the game
 - Weather effects
 - New sfx for playing cards
 - Camera track for ending


That would cover the rest of the game features as I originally planned. However,
I'm also considering a second ending for the game.

It feels a little disjointed that the game is about math puzzles, but you can 
beat it by just leaving in a car. I should A. make it impossible to leave in the
car until you've done more chores, and B. add another ending as a reward for
beating all of the math puzzles instead of doing your chores.

That would be a good thing to do after the game's initial release. I'll stick to
the central todo list for now, but keep marinating on that idea.

# Final Touches
Today I had two primary tasks, fixing induction, and adding the custom camera
track for the ending cutscene. If I find the time, I also want to improve the
audio and add weather effects. 

It is now 1:30pm, and I have successfully realized the math system in full.
It's a buggy mess, but not because of the internals.

## UI Bugs
I wanted to use animations to clean up the UI. Whenever a menu appears, it comes
with an animation. This creates a space in time when the menu is neither fully
open nor fully closed, and in that period of time the game can continue requesting
to open or close the menu. This causes bugs.

Every menu in the game works like this, and since I didn't plan ahead for this
case, it would probably take days to fix everything. I was able to use shortcuts
to clean up most cases that appear in game, but you can still totally corrupt the
UI using cheats.

The technical term for this problem is idempotence. If the menu is requested to
open 10 times, it should only open once. It's not that hard to achieve if you
plan for it, but it's not the default.

## Induction
The way the actual induction works is pretty interesting. Induction is a
tactic, just like the other tactics. However, it acts on the tactic to its 
right. In game description:

"If the the tactic to my right can be applied at least twice in a row, apply it repeatedly until it cannot be applied anymore."

When the player makes a move, the math system reads the list of tactics the
player wants to use, and checks if the first tactic matched any of my hard-coded
paths in the dialogue tree:

```gdscript
if lane.is_empty():
	result.compatible_query = ""
else:
	var query := make_response_query_from_lane(lane)
	for r in line.responses:
		if r and r.text == query:
			result.compatible_query = query
			result.compatible_index = 0
			break
```

that "make_response_query_from_lane" function turns the first card played by the player (played cards
are queued in the "lane") into a string, then matches it to a dialogue response.
For example, the Successor Substitution tactic becomes "Successor Substitution",
which then matches a response.

But if the tactic has the "Metatactic" attribute, like Induction, the make_response_query_from_lane
function adds the next card after it in parentheses:

```gdscript
const QUERY_KERNEL_META := "%s (%s)"
const QUERY_KERNEL_SIMPLE := "%s, %s"
func make_response_query_from_lane(lane:Array[MathTactic]) -> String:
	var q: String
	
	for i in range(lane.size() - 1, -1, -1):
		var t := lane[i]
		if !t:
			continue
		if q.is_empty():
			q = t.name
		elif metaattribute in t.attributes:
			q = QUERY_KERNEL_META % [t.name, q]
		else:
			q = QUERY_KERNEL_SIMPLE % [t.name, q]
	
	return q
```

So passing Induction, Apply Successor to the math system creates the query
"Induction (Apply Successor)". And that was how I encoded responses using induction.

## Camera Trick
In RoachGame, an older project of mine, I had a system for producing an "xray"
camera. This camera is a second camera that sits inside of the main camera, and
points towards the player or another point of interest, and has a deeper clipping
plane than the main camera, so obstacles won't appear in the way. Then, I use
a Subviewport to composite this view over the main camera.

This is pretty jank in Godot. Godot does not support skewed clipping planes, so
if the surface being clipped against is steep relative to the camera, half the
xray camera is a little less xray than desirable. But it does work, and there is
one spot in particular where I want to use it.

Yeti's garage is a low-ceilinged area within a larger outdoor area. If the xray
camera could work here, I would be satisfied. I know this is off-topic, but I
really like porting code from old projects and it would be a pretty slick effect.

Here is the old XRayView script from RoachGame:

```gdscript
extends SubViewportContainer

@onready var outer_viewport:Viewport = get_window().get_viewport()
@onready var outer_camera:Camera3D = outer_viewport.get_camera_3d()

@onready var inner_viewport:SubViewport = get_node("SubViewport")
@onready var inner_camera:Camera3D = get_node("SubViewport/Camera3D")

@export_node_path("Node3D") var subject_path := NodePath()
@onready var subject:Node3D = get_node_or_null(subject_path)

@onready var mat:ShaderMaterial = material

var base_size := -0.5
var max_size := 1.0
var current_size := base_size
@export var size_speed := 3.0
var target_size := base_size

@export var bias := 0.9

func _process(delta):
	inner_camera.global_transform = outer_camera.global_transform
	update_inner_viewport()
	
	if subject_on_screen(): 
		update_inner_frustrum()
	
	update_current_size(delta)
	if (current_size > 0.0 && subject.to_local(inner_camera.global_position).y > 0.0):
		mat.set_shader_parameter("scale", Vector2.ONE * current_size)
		visible = true
	else:
		visible = false
	
func update_inner_frustrum():
	var w1 := outer_width()
	var w2 := inner_width()
	
	var ideal_size := outer_camera.size * w2 / w1
	var ideal_near := outer_camera.near
	var sn_ratio := ideal_size / ideal_near
	
	var subject_position := subject.global_position
	var inner_subject_vec := (inner_camera.global_position - subject_position)
	var inner_subject_vec_normalized := inner_subject_vec.normalized()
	var inner_position := inner_camera.global_position
	var raycast := InterpUtil.raycast(
		subject_position, 
		inner_position, 
		outer_camera.get_world_3d(), [subject]
	)
	if !raycast.is_empty():
		subject_position = subject_position + (raycast["position"] - subject_position) * bias
	
	var subject_inner_pos := outer_camera.to_local(subject_position)
	var subject_depth := -subject_inner_pos.z
	
	if subject_depth >= ideal_near && !raycast.is_empty():
		target_size = max_size
	else:
		current_size = base_size
		target_size = base_size
	
	inner_camera.near = subject_depth
	inner_camera.size = maxf(sn_ratio * subject_depth, 0.0001)
	inner_camera.frustum_offset = Vector2(subject_inner_pos.x, subject_inner_pos.y)

func update_inner_viewport():
	position = subject_screen_pos() - inner_viewport_margin()

func update_current_size(delta):
	current_size = InterpUtil.interpolate(current_size, target_size, size_speed * delta)

func outer_viewport_sizef() -> Vector2:
	return Vector2(get_window().size)

func inner_viewport_sizef() -> Vector2:
	return Vector2(inner_viewport.size)

func inner_viewport_margin() -> Vector2:
	return .5 * inner_viewport_sizef()

func subject_on_screen() -> bool:
	var screen_pos := outer_camera.unproject_position(subject.global_position)
	return screen_pos == screen_pos.clamp(Vector2.ZERO, outer_viewport_sizef())

func subject_screen_pos() -> Vector2:
	return outer_camera.unproject_position(subject.global_position)

func inner_width() -> float:
	var rect2 := inner_viewport_sizef()
	return minf(rect2.x, rect2.y)

func outer_width() -> float:
	var rect2 := outer_viewport_sizef()
	return minf(rect2.x, rect2.y)
```

Works great in that game. But there's clearly some questionable code here..
why am I setting a shader parameter?

After 30 minutes of tinkering, I haven't made any progress porting this to the
current project. I was able to get the xray camera to appear, but it was off-center
and not zoomed correctly. I'll come back to this after the camera track is working.

## Camera Track
The idea with a cutscene is to make a copy of the current camera, make that the
main camera, then animate that camera to some desired positions in the map.

I think the best thing to do here is to actually use two copies. One copy to
tween between the in-game camera and the cutscene camera, and a second copy to
be the cutscene camera. That way, the cutscene camera can be on a preprogrammed
animation track, without having to do any dynamic tweening stuff, and only the
first copy has to do a tween.

```gdscript
class_name CutsceneSystem extends Node

@export var cutscene_player_group := &"m_cutscene_player"
@export var cutscene_camera_group := &"m_cutscene_camera"
@export var ui_root:CanvasLayer 

func start(cutscene_selector:String, time:=2.0) -> void:
	var main_camera3d:Camera3D
	var target_camera3d:Camera3D
	for c in get_tree().get_nodes_in_group(cutscene_camera_group):
		if c is Camera3D:
			if cutscene_selector in c.name:
				target_camera3d = c
				var v := c.get_viewport()
				if v:
					main_camera3d = v.get_camera_3d()
				break
	
	if !target_camera3d or !main_camera3d:
		push_error("Tried to start cutscene ", cutscene_selector, " with no target camera present.")
		return
	
	var tween_camera3d = main_camera3d.duplicate()
	tween_camera3d.transform = main_camera3d.global_transform
	tween_camera3d.top_level = true
	
	get_tree().root.add_child(tween_camera3d)
	
	ui_root.visible = false
	
	for p in get_tree().get_nodes_in_group(cutscene_player_group):
		if p is AnimationPlayer:
			if cutscene_selector in p.name:
				p.play("Cutscene")
				p.advance(0.1)
				p.stop(true)
	
	tween_camera3d.current = true
	await tween_camera(tween_camera3d, target_camera3d, time)
	
	print(target_camera3d.global_transform)
	target_camera3d.current = true
	
	for p in get_tree().get_nodes_in_group(cutscene_player_group):
		if p is AnimationPlayer:
			if cutscene_selector in p.name:
				p.play("Cutscene")
				p.advance(0.1)
	
	set_process(true)
	tween_camera3d.queue_free()

func tween_camera(c1:Camera3D, c2:Camera3D, time:float):
	if !c1 or !c2:
		return
	
	var t := create_tween().set_parallel(true)
	t.tween_property(c1, "keep_aspect", c2.keep_aspect, time)
	t.tween_property(c1, "cull_mask", c2.cull_mask, time)
	t.tween_property(c1, "h_offset", c2.h_offset, time)
	t.tween_property(c1, "v_offset", c2.v_offset, time)
	t.tween_property(c1, "doppler_tracking", c2.doppler_tracking, time)
	t.tween_property(c1, "projection", c2.projection, time)
	t.tween_property(c1, "fov", c2.fov, time)
	t.tween_property(c1, "near", c2.near, time)
	t.tween_property(c1, "far", c2.far, time)
	t.tween_property(c1, "global_transform", c2.global_transform, time)
	print(c2.global_transform)
	await t.finished

func _process(delta: float) -> void:
	var found := false
	for p in get_tree().get_nodes_in_group(cutscene_player_group):
		if p is AnimationPlayer:
			if p.is_playing():
				found = true
				break
	
	if !found:
		ui_root.visible = true
		set_process(false)
```

The resulting system is actually pretty scuffed. I really don't like these
"advance" calls. The reason they are there is that the initial keyframe of the
cutscene animation, in my case, affects the transform of the target camera that
the tween camera is trying to track to. So, if that animation is not processed
at all before tweening, the tween camera does it's thing, then there's a jolt
when the animation starts. I could probably smooth that over with more diligent
use of animations in the editor, but it's good for now.

The game now has an ending cutscene, and even a credits scroll built into the
animation! I'll build on this tomorrow with music. For now, I have to make
this outdoor area snowier.

## Snow

This (great) tutorial by Ryan King Art for snow gave me basically everything I needed. It needed some adaptation to
match the other low poly models in my game, but I basically grew up on
Blender shader nodes, so the new geometry node editor is pretty intuitive to play
around in.

![Snow in Blender](https://www.youtube.com/watch?v=wHgxC1Osg84)

The trick works by essentially spawning a bucket load of spheres around the
top half of a mesh, then reducing those sphere into meshes themselves. The
mesh is then simplified using a "merge by distance" node, though I really
wish geometry nodes offered a proper decimate feature.

Using some truly heighnous merge by distance values actually creates a pretty
natural looking snow effect for low poly, as the primitive merging algorithm
brutally rips holes in the generated snow mesh, making the rocks underneath look
more detailed than they really are. I'm pretty happy with the results.

![North Forest Cutscene View](media/northforest.png)

Another good rule of thumb is that further away objects can get away with larger,
lower density snow clumps.

Those trees were generated via a "hair" particle effect. By default, hair
conforms to the normal, or direction, of the faces on a surface, which looks
pretty unnatural for trees, but I found a forum post talking about how giving
the hair "velocity" makes it stand up straighter. This approach is good because
the trees still have some variation.

The North Forest scene is still, by far, the heaviest scene in the game, with
maybe 40 or 50 thousand triangles in total, just because of all the detail in
the snow. I'll be testing the web export later today to make sure that's all
ok.

The hard part was using those geometry nodes. For multiple animated characters
to work in my game, the easiest approach is to give them separate blender files,
exported to separate glb files, then arrange the separate scenes in the editor
in the Godot. This is because the way blender groups and exports animation actions
is sort of under the assumption that one file will have one animated character.
I could get around it with clever use of AnimationTrees, but I don't feel going
through more tree torment.

It would be great if I could take these geometry nodes I just made, and place
them in a different Blender file. My first instinct was to copy and paste the
nodes between windows, which used to work with shaders. Nothing happened.

I go to another tutorial on how to use Blender's asset browser, since I think
that allows sharing stuff between files. But the buttons they need me to click
are all greyed out.

Eventually, I gave up on the asset browser and found I could smuggle the
nodes across files by copying an object using the nodes. 

Some of the geometry node modifiers didn't apply for some reason, but after
baking them in, I finally have snow! Now for the hard part: snow!

## Snow
I wanted snow from the sky, as well as on the ground. This was less interesting.
Just hours of tinkering with gpu particles, skyboxes, and distance fog to get the
right balance. My main issue with the outdoor area is that it didn't *feel* out-
doors compared to the indoors areas. Now it does. 

This did actually take longer than the snow on the ground. I think the most
interesting technical thing that happened was that I was using a billboard
material for the snow sprites, but by default, billboard materials are incompatible
with scaling. So when the particle system tried to scale the particles, nothing
happened at a visual level. Luckily, billboard materials have an additional
option to enable scaling.

![In the snow](media/yetisnow.png)

I love how the effect
comes together with the environmental sound, in particular. Standing here makes
me feel cold in real life.

In Godot, there are GPU particles, particles handled by the GPU, and CPU particles,
particles handled by the CPU. GPU particles are needed for my case because they have settings for turbulence, which makes the snow jiggle around in the arrow a lot like in real life. I wasn't sure if GPU particles would be supported
by the web rendered. I guess now is a good time to check the web export.

The North Forest area, altogether, also loads concerningly slowly in the editor.
I'm expecting to have to go back into blender and maybe turn some of the trees into
cardboard cutouts to save on geometry processing.

## Emergencies
Ok. Just going to export for web and..

Why can't I move?

WASD movement works, but mouse movement doesn't. I can't open dialogue, either,
not even through the console. The console works.

Looking back through the export settings, I had used a special export mode 
called "export selected resources and dependencies" earlier in development. In
this mode, you select which resource you want to export. Only those resources and
the resources they use are included. If you should happen to, I don't know, add
more resources later, the default is to *ignore* them in the final build.

Such assets like, I don't know, the inventory system. And the cutscene system.
And the math system. Tertiary mechanics, I'm sure, but I would like to include
them in my game, so I had to redo the config for the export.

This is why I structure my Godot projects with the actual part of the project
used by Godot Editor in a subfolder. Ideally, the export mode is "export all",
and the godot folder only has game-relevant assets. I think I did things in this
way because I didn't want to include certain addons in the build? That's sort of
a premature optimization, though, especially considering I'm about to mail 50k
triangles to the web gpu as punishment for the player daring to go outside.

Even after fixing this, and including the necessary assets in the game to play
the game, the game is not playable.

Dialogue options that rely on the inventory do not appear. Doors do not work.
Math doesn't work. I'm pretty sure this is the extent of the issues.

### Miscelaneous Errors
Looking at the browser's developer console, Godot games actually output fairly
legible error messages. It looks like the function responsible for loading the
player's math data is crashing because of some weirdness about typed dictionaries.

Untyped dictionaries it is.

Next is another type error, also with the same character data loading code. These
errors are emitting when I try to open a math problem. There's probably some larger
issue about the engine not exporting my custom scripted types correctly.

Now that the web build is at least exporting without causing immediate errors,
I can deploy from the Godot editor, and inspect those same errors straight in
the editor.

This error was caused by me trying to be a fancy programmer, earlier, when I 
observed that the player's math tactics could be stored using a copy of the
system that deals with the player's items. This led me to make a few abstractions
that are shared between the two systems, including one known as CharacterDataLoader.

CharacterDataLoader had a hidden assumption in it, where if auto_create was
true, it would assume the type it needed to return was a SwiftInventory, when in
reality it may be a SwiftInventory or a MathCharacterState. The "default" value
is now passed as an additional argument, totalling 9 arguments for the whole
method! This terrible. Fancyness is terrible. I will never be fancy again.

Even then, that still does not fix any of the apparent gameplay issues. And if
the previous issue was funcitonal, why did it only come up in the web build?

To be honest, I'm a little stuck, then I learned something awesome.

### Super Remote Debugging
It turns out, when you launch a web build from the editor, the remote debugger,
somehow, attaches to it. I can inspect the game's live scene tree and state in
the editor while it's running in my browser. I can even modify scenes and scripts to some
degree and those changes will appear instantly in the running game. That's super convenient!

I knew about this feature to some extent, but this is my first time actually seeing it
in practice. It might just be good practice to develop the whole game like this,
next time, if I'm aiming for a web target. 

In the time it took me to figure that out, I have an idea for diagnosing the
earlier issues. Ironically, it could not be less relevant to the presence of
the remote debugger, but I'll try to make use it for it's full potential where
possible.

It's getting late. I hope I figure this out soon!

DirectoryListSearch has slowly grown into the backbone of the entire game's
resource loading transactions. Since it's very convenient from the perspectives
of LimboConsole, UI elements, and the map loader to invoke resources using short,
memorable strings, that system is used everywhere. If the character data loader,
which depends on DirectoryListSearch, isn't working, maybe the error is there.

So, I polluted the script with print statements to check it out.

```
looking up and loading Yeti with ["res://math/loot"] and [".tres", ".res"]
found resource: <null>
```

Sure enough, it's not working. That's the call that loads the player's initial
deck before opening a math problem. The result is that the player's deck contains
0 cards, from which they draw 5 cards, failing each time, to produce a hand of
0 cards. The total effect is a blank screen for the card game.

I know I said earlier that making a resource management system for Godot is
overkill, since it already has a resource manager, and I still mean that, in
the context of vibecoded addons. But I might try a dedicated resource loader
addon in the future, to solve this problem for me.

After an hour of forum surfing, I find this little setting in your Project
Settings called "editor/export/export_resources_to_binary". In theory, this option
shouldn't break things. I fixed DLS to always go through ResourceLoader- Godot's
resource system -when validating paths instead of using DirAccess or FileAccess,
specifically to avoid any conflicts that could come up from the export process'
tendency to shuffle around paths. Which I already knew about.

My favorite forum post was a link to a tutorial by a guy with an AI generated
profile picture speaking authoritatively about how DirAccess is the correct way
to do what I'm trying to do. This is, in fact, incorrect. Current versions of
Godot are better at documenting the way that the engine plays with paths behind
the scenes for the sake of runtime efficiency (I think?) and are clear that
the paths we programmers invoke are sort of virtual, "resource paths", that mean
something to the ResourceLoader system, even if they don't mean anything to 
the actual file hierarchy.

But for some reason, respecting the ResourceLoader is not enough. I have to
uncheck this stupid little box, and like that, everything works.

### Fonts
Next problem, the font.

![Font problem](media/yetifont.png)

I added a custom font the last day I worked on this, and it does not work in the
browser. The font is loaded via a SystemFont resource, which expects the user's
environment- the browser in this case -to bring its own font to the party. I
asked for Garamond, and Firefox responded "null". Let's see if I can find some
better options.

This approach is flawed because I'm using baked textures for the math tactic
cards. So, if I ship the game with a set of textures baked using one font, and
the user loads a weird fallback font via the SystemFont loader, the cards won't
match the rest of the game. The best move is probably to provide a font file.

It's pretty easy to find fonts online under an "open font license" which allows
for unrestricted use. I can get Garamond in this way, but another font, Newsreader,
looks better.

However, when I export the project now, it falls back to the default Godot
font.

These sharp fonts against dark backgrounds have a very good readability at
low resolutions. I've been testing at different window sizes and aspect ratios,
since my game is intended to run in the browser, and I'm very satisfied with
the results.

### Performance
By my estimate, it takes around 1 entire minute to load North Forest.

The map loading system assumes that loading the map will take time, and blacks
out the screen for this portion of time. When the map is loaded, the screen
is faded back in as the map is then loaded.

What's the difference between loading and loading? Well, there's files on disk,
which can be loaded into memory, and then there's objects in memory, which
sometimes need to be *unpacked* into their true form. My map loader assumes that
unpacking will be relatively easy. Let's check if that assumption holds:

Loading north forest:
 - Black screen (25 seconds)
 - Unpacking (1:40 !!!)

Neither of these times are acceptable. 

Since the export settings fiasco, I have found a superior export mode: export
all resources in the project except selected. This gives me something incredibly
valuable: the ability to export the game without a bunch of useless debug
code. The game exports about 70% faster now, meaning I can iterate on the web
build very fast.

I don't want to rewrite my map loader at... 9:30pm. I want to eat. So I'm going
to do some presence/absence testing to see what's really causing this performance
struggle.

My first suspicion is that the forest: all those trees and the mountain in the
background, are causing the issue. Removing them, we get:
 - Black Screen (15 seconds)
 - Unpacking (2 minutes ????)

Removing 30k triangles from the scene *increased* the unpacking time by 20 seconds.
I think this is good news. Because it means I can keep the forest. It's possible
something less intuitive than many, many triangles is getting in the way of
Godot's ability to unpack this level.

Next suspicion is the GPU particles. Adding the forest back in, and removing
the particles, we get:
 - Black Screen (15 seconds)
 - Unpacking (1 second)

I knew it! It's almost like giving GPU particles to a machine that (kind of) only has
a CPU is a bad idea!

Ok. What do I do now? I really want the GPU particles effect. Can I emulate
turbulence and collision on a CPUParticles? First, I should check if CPUParticles are even
performant.
 - Black Screen (15 seconds)
 - Unpacking (1 second)

That's good to see. Unfortunately, the CPU particles suck. I can live without
turbulence, but I'm going to do some research into collision.

A quick search and the answer is no. You cannot to terrain collisions with cpu
particles.

The only obstacle in my scene I really care about is Yeti's garage. As long as
I can keep snowflakes from clipping through the garage, I'll be happy. This
can be achieved by breaking up the CPUParticles into multiple individual particle
sets, with different regions that sort of eat around the garage. The only place
where immersion is broken then is when the camera is directly above the garage.

Much, much earlier in development, I scrapped a camera spring arm that would
jolt the camera in front of whatever was between it and the player. Well, I
didn't scrap it entirely. I just disabled it by removing all of its collision
layers. Collision layers are filters for the physics world. By disabling all the
layers on the arm, it was basically just a node that did nothing. 

So, I made the next logical step: giving the garage it's own collision layer,
unique among the entire game, with the specific purpose of using the camera
spring arm, then enabling the camera spring arm for that layer.

The total effect is that you have a little bit of a primer before you fully
"go outside". You get to see the snow, now gratefully not clipping with the
cieling. 

## Todo Tomorrow
 - Settings menu that pauses the game, adjusts audio, and resets save data
 - Extend some of the music tracks, they feel a little short
 - Credits music
 - Use the same bass instrument across the music tracks so they feel more uniform
 - Add an intro conversation explaining some of the basic mechanics of the game
 in-character
 - Add an auto save system
 - Add a button to the credits to return to the game
 - Upload the dang game!

The fact that the game holds together enough that the music, of all things, is
the most noticeable failing. I'm happy with myself.

It's 10:30. I'm getting out of here.

# Final Final Touches and Reflection
It's 1:20pm. I think I'm done. Like done done. I have to export the game, set
it up on my website, on itch, maybe post about it, take a long shower, and give
final recommendations on the tools I used.

![Screenshot from the game](media/yetiscreen2.png)

![Screenshot from the game](media/yetiscreen4.png)

![Screenshot from the game](media/yetiscreen1.png)![Screenshot from the game](media/yetiscreen3.png)

## Breakdown of tools used
List of tools and major features used:
 - Ableton
 	 - Presets
	 - Tension
	 - Operator
	 - Sends
 - Audacity
	 - Live effects
	 - File Conversion
 - Blender
	 - Glb exporting
	 - Animation
	 - Materials
	 - Texture paint
 - Freesound
 - Godot
	 - Pathfinding
	 - Subviewports
	 - UI
	 - Groups
	 - Postimport scripting
 - Godot Addons
   - Card3d
	 - DebugDraw
	 - DialogueManager
	 - ICODOT
	 - LimboConsole
	 - SwiftInventory
 - Obsidian
 - Pixabay
 - Sketchfab
 - VScode

The real powerhouse of this project was definitely LimboConsole. Especially
towards the end of development, I spent more time testing with the console than
testing in game. Most actions in game have doubles in the form of console commands.
This one is a permanent pick for future Godot projects.

Card3d is also good. It offers a solid framework for your card games, and it's
so much better than its competitors that I would rather do a bunch of crazy
Subviewport and texture generation logic to jam the 3d assets into a 2d UI than
use existing 2d specialized solutions, reason being that Card3d just works really
well.

SwiftInventory and DialogueManager I put up with to save time. They're ok, but
they're *way* too complicated for the systems they actually represent. If I
have to manually set the size of an inventory for its items to be accessible again
I'm going to throw my laptop out of a window. DialogueManager also has all of
these weird syntax rules that feel like they were more included for the programmer
to flex their programming skills than for me to flex my writing skills. The line
randomization is nice, though. These addons are what the kids call "batteries included".

Postimport scripting was definitely a mistake, in this case, but very promising
for future projects. If done carefully, it has extremely high potential to speed
up the development process. I think the main issue is that Godot isn't for
super careful development in that style. I compared this feature to Rust proc
macros earlier, and just as Rust proc macros would feel out of place in Godot,
Postimport scripts feel out of place, too.

I've been using Blender for so long that I take for granted amazing it is. Blender made it not just possible, but easy to lay out complex
3d scenes with decent graphics for a solo developer who was explicitly not paying
much attention to game visuals. I did get a bit obsessed with the outside area.
My only complaint with the visuals is that I didn't go back and upgrade the
earlier areas to match.

## Developement style and work ethic
I am alive, after all this. I missed a text from my friends yesterday because I
was working too obsessively. And I stayed up late many times. Could this have
been avoided?

While I won't be porting much of the code and assets I made for this game to
future rpg ambitions, I will be bringing with me a truck load of *experience*
on what goes wrong in this shape of game. One big benefit of the inventory and
dialogue addons is that I got to keep a high level perspective on these issues
for the majority of the project. Issues mostly consisting of:
 - Screwy UI
 - Losing track of the wiring between systems, even when those systems are well defined

My programming style was heavily data oriented. The game benefits from this on
the performance side by preloading most of its code and UI and only dynamically loading
levels and the player. This was not a change I had to make for the sake of performance,
but rather a free side effect of diligent ECS.

But that second weakness in particular is an interesting problem to think about.
I think I should try a different game engine that is better suited to this way
of thinking about groups, or look for solutions in Godot that functionally replace
groups in a way that is more idiot proof.

As for personal health, once I actually had the time to work on the game, I
fell into a steady rhythm, and was mostly able to maintain my physical and mental
health throughout this week because I was off work. However, most of my life, I
will not be off work. And even if game development became my full time job, I
could be better to make space for other commitments that can and should come up
in a healthy life.

Working less healthily is tempting, but my personal experience suggests it isn't
any more productive. I got about as much done on the bad days as the good days.

That being said, it's ok to suffer for your art from time to time. The smartest
thing I did was put a time limit on it.. A time limit of last wednesday. Well,
we almost made it.

I think here is where that high level perspective actually works to my detriment.
I was *always* thinking about the big picture. How does the game come together
as a whole? That's a great thing to pay attention to, but it made me impatient. Being able to break down problems into
smaller problems and store worries for later is a crucial skill in any trade.
Maybe putting more emphasis on that next time will help me avoid some of the
obsessive work style.

## Future plans
I definitely want to do a devlog again. I'm running a bsky where I occasionally
post terrible sketches of my "East Breach" setting, the real hardcore RPG with
all the bells and whistles which I dream of making.

But this game is cool too. I want to add more endings.

Life is going to require me to step away from game development for at least a
month, though, so I'm in no hurry to decide.