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