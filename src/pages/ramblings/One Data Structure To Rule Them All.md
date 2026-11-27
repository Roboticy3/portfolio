---
layout: ../../layouts/MarkdownLayout.astro
title: "One Data Structure to Rule Them All"
description: "In which Pablo makes some ill informed arguments about his favorite data structure."
---

Don't get me wrong, the only data structures are integers and arrays. But if you must have something more, we can build more complex structures to make it easier to build software.

This article is about a fairly developed framework for representing systems on a computer called Entity Component System, the native data structure and architecture for all things game development.
# Entity Component System
Entities are objects with no special properties. At their most reduced form, they can be represented by unique integers and nothing more.

```dot
graph {
  entity;
}
```

Components represent behaviors. Components can be attached to entities. If entities have a unique id, this can be achieved by giving the component a copy of that id. Components each have a "type" or "group" which organizes them into disjoint sets. Functions may be implemented on components to do things in the game. Attaching a component to an entity is analagous to "enabling" or "defining" the behavior for that entity.

```dot
digraph {
  entity;
  c1 -> entity;
  c2 -> entity;
  c3 -> entity;
}
```


The "system" in ECS doesn't stand for the fact that ECS is a system for organizing data, but rather refers to literal functions in the structure called "systems". Systems are functions that iterate over entities with components of certain types attached.

```dot
digraph {
  label="square system: iterate over square entities";
  
  ss [label="square_system()" shape="box3d"]

subgraph cluster_a {
  label="square entity";
  e1;
  c3 [shape="box"]
  c1 -> e1;
  c2 -> e1;
  c3 -> e1;
  
  q1 [label="q1: square_system() \n finds square component \n on entity e1"]
}

subgraph cluster_b {
  label="not square entity";
  e2;
  c4 -> e2;
  c5 -> e2;
  c6 -> e2;
}

subgraph cluster_c {
  label="square entity";
  e3;
  c7 [shape="box"];
  c8 [shape="box"];
  c7 -> e3;
  c8 -> e3;
  c9 -> e3;
  
  q2 [label="q2: square_system() \n finds two square components \n on entity e3"]
}

  
  
  
  ss -> q1 ;
  q1 -> q2 [constraint=false];
  q2 -> ss [constraint=false];
}
```

I like to use an allegory with Biology: think of systems as "stimuli", components as "behaviors," and entities as "individuals." The sun rises in the morning and provides heat. That's a stimuli, a system. Birds tweet in the morning. But in object oriented programming, that statement is a trap! You might make a class "Bird" and implement the tweeting behavior on it. However, if another animal started tweeting in the morning, or making sounds in the morning in a similar way, like a cricket, you would have to change your code. "Birds tweet in the morning" should not be a trap or trick statement. Instead, it is a component, or behavior, and the bird is an entity, or an individual.

Should another individual that is not a bird begin tweeting, this can be represented by simply adding the tweeting component to the new entity. Should birds stop tweeting, their component can be removed from their definitions.

A crucial ability of ECS is that of freely changing which components, entities, and systems are present in the program with minimal friction.

## Why use ECS?
The goal of ECS, as with most architectures, is to make decisions during development easy. For example, to implement typing text into a text editor:

This feature involves connecting a key press to a key press listener (component) and a document (component) attached to the same entity. A new system detects key presses, and relays them to bundles of key press listener, and document, placing the glyph of the key in the document body.

```dot
digraph {

S [label="System: Typing Text into a Document"]

subgraph a {
label="Document Entity"

Document -> Entity
KeyPressInput -> Entity
q [label="Query: Entities with
Document and KeyPressInput
Components"]
}

S -> q


}
```

Typing "must" be a system. Because the user is providing input to the program that can't be predicted and baked ahead of time, and because typing is an action with a visible result: text in a document. 

A document stores data, its text, so it must be a component.  Since the entity itself doesn't store anything other than its identifier, data must be thought of as behaviors.

The key press listener doesn't "do" anything (though it may be a nice place to store additional state about the keys pressed). For now, it's just a tag so the system can locate the entity with the document without, for example, also locating a document that should be "locked" and not editable. Really, it would also be sufficient to only have the document component.

If the document text editing logic grew in complexity, the Document component could grow or split into multiple components to match. If documents were needed for purposes other than editing text, such as storing or displaying text, the document component could be reused on new entities without the key press listener component.

Let's try to make a different decision. Say.. The document is an entity. Well, entities are typically only ids, so storing document text in an entity would be an antipattern here. Say the typing system was a component, then there would be no interface between the key press event and the game logic. What I'm trying to say is that there's basically only one way to do this.

Compare that to object oriented programming, where the document class would likely become a powerful point in the design as questions of who "owns" what actions come into play. The result is one heavy document class surrounded by boilerplate helpers.

> I'm not someone who thinks object oriented code is complete crap, but I do find it a lot easier to mess up than ECS. I should say, this special framework doesn't make you invincible, either. No matter what your approach is, it always helps to sketch out the plan for a software on paper or a digital diagram first.
## Other considerations
ECS architectures often hide the systems part from the programmer. A common system is a system that gets a component c of type T implementing a function f, and calls f(c). This is your `update` and `_process` loops in scripted game engines. The scripts are components, and the script functions that "run every frame" are really being invoked by an "update system," which collects all scripts each frame and runs them.

Another common shortcut is to search the "world" (the collection of all entities and components) by their entities, instead of their components, and even give entities full memory management priveledges of their components. This is acceptable but has performance impacts when the number of entities increases into the thousabds, or tens of thousands, because the program has to do more work to locate and manage each individual component. The "better" approach is to have one flat list or memory pool for each component type, and have the systems query these pools directly. Speaking from experience, this approach is much harder to implement, though there are options out there who do it for you.

ECS is usually supported by other concepts, such as a recourse loader to store objects which should be accessible across multiple systems regardless of components, or "schedules", prebuilt events for systems to attach to.
# Bevy and Rust
[Bevy](https://bevy.org/) is a game engine written in the [Rust](https://rust-lang.org/) programming language. This is not a Bevy tutorial. I bring it up because Bevy has a particularly lovely ECS implementation, and I attribute most of my understanding of ECS to doing Bevy tutorials and reading Bevy docs. If you want to learn ECS and learn it well, I strongly recommend this engine and its documentation.. After a Rust primer, of course.

A good Rust library should leave you with new understanding and a small amount of existential dread. I don't even like Rust, as a language. I think it suffers the same complexity issues that C++ suffers from. But last week I was writing a parser for a custom scripting language. I was struggling to implement my own, and thought I would see if Rust's rich developer community had any tools to offer. Surely enough, they did. The [logos](https://docs.rs/logos/latest/logos/) package provides tools for building lexers. And just reading the example code made it make sense why my entire project wasn't working.

Lexing is a processing step in a compiler that turns text into tokens. My lex made a distinction between "meaningful" and not meaningful tokens by deciding which tokens would keep a slice of the original text that produced them. However, this distinction should not be made during lexing. Simply in how Logos asks the programmer to define tokens, this truth is revealed, and I saw what I was doing wrong. It's like, there's self documenting code, then there's code that's so self documenting it documents *your* code, fixes a bug, and reviews the PR for you on the way out. Amazing.

Using Bevy was a similar process for ECS. They make the additional limitation that only one component of type T can be attached to any 1 entity (for example, the two square components attached to e3 above would actually be invalid here) allowing for some supremely clean queries. I don't recommend Bevy for large game development projects, because they don't have a (good) out of the box solution for serialization and deserialization as of writing, but definitely worth a weekend or game jam.
# SQL
One insecurity I have as someone who makes videogames is not being taken seriously as a software developer.

Making videogames has a lot of overlap with software development, but is not the same. Most notably, the common suite of tools starts and ends at git, linux, basic administration tools and some programming languages. If you put a career software developer into the Godot editor, Blender, or, God forbid, Hammer, the raw UI flakiness eminating from these cursed tools would burn them like a vampire in the sun. Conversely, if you went to your local furry convention and nabbed a game developer, then put them in a cubicle at a tech contractor, the dense organization, buearocracy, and structure of the job would slowly drive them to the point of running and hiding in a cabin in the woods and only communicating with the outside world over RSS Feed.

I'm exaggerating slightly. But I've spoken with many people in tech who think that game development is unapproachable to them, and vice versa. I disagree. My proof is that you've all secretly been using the same data structure the whole time. 

Bear with me. 
## Injection
Goal: show that [SQL](www.w3schools.com/sql) can implement ECS extremely well.

For each component type "T", execute:
```sql
create table T (
  entity_id int PRIMARY KEY, 
  field_1 int,
  ...
)
```
Where field_1: int, ... are data held by components of type T.

The `PRIMARY KEY`  constraint is optional. Adding it will provide the same "one component of type T per entity" limitation that Bevy has.

For each system requiring components of types "A", "B", ..., prepare:
```sql
select * from A join B join ... on entity_id
```

Executing that query will iterate through all entities with components of types "A", "B", ...

And that's it! Yes, you would need some extra wrappers and functions to add, remove components, serialize and deserealize field data to sql queries, but that's basically an entire ECS implemented in 2 queries. And fairly standard data analysis queries at that. For a clean interface, I recommend trying to make an ECS game with pygame and pandas for the queries.

I did actually do this for a weekend project with a friend, making a game using Raylib and C, and it does work. 

## Component Normalization
For people who work with SQL and data analysis, splitting objects into components might be reminiscient of the "normal forms". A sign of a good component layout is that they have [second](www.geeksforgeeks.com/dbms/second-normal-form-2nf) or [third](www.geeksforgeeks.com/dbms/third-normal-form-3nf) normal form, since it means that there are no "hidden dependencies" between disperate components. A strong implementation of ECS can pretty much guarantee [first normal form]() for all structures within by being careful about how component data is defined and serealized.

Note that SQL does not translate back into straight ECS necessarily. SQL can achieve much more complex structures, with nested relations and different schemas and composite keys and so on. I think another good takeaway from this exercise is that ECS is sufficiently powerful for representing a lot of things, so doing something much more complicated than what's above in your database might be unnecessary.  
# OOP
We can sort of sneak our gaming sensibilities into the world of object oriented programming using tricks from ECS. The main weakness of most OOP systems, compared to ECS, is the lack of a "system" abstraction. At best, you might have an EventManager singleton or an Observer pattern for making your program actually do things in response to user input or other events.

While there aren't any cool shortcuts to implementing ECS in OOP projects like there was for SQL, we can still take inspiration from components and entities to better structure our classes.

You probably already know about "composition over inheritance" in this context. If A inherits B, its probably better for A to compose B. But let's go one step further using the lessons from earlier. 

First, is A an entity? That is to say, does A represent a collection of various behaviors on a single individual? Is A not composed by any other classes?

If the answer to any of the above is "yes," then ECS wisdom says that A should not hold data. Not only should A compose B, but if A has any loose data members, these should be wrapped in new components C, D, ... however it makes sense to separate them into classes, then composed into A. Not just composition over inheritance, but composition over membership, too.

## Nesting
Second, is A deeply nested in the class composition tree of the software? Is it possible to nest it less and still retrieve instances of A where necessary?

By "composition tree" I mean the UML diagrams of your software with only the composition arrows shown: the composition relationships between all classes in the system.

Deep nesting is when A is composed by B, B is composed by C, C is composed by D, and so on. Many, many compositions before a top-level is reached. Composition, ideally, is "lax" in that the composing class doesn't do much to manage the composed class. In some cases, the composed member is public, or at least has exposed getter and setter methods. So, if composition is nested like this, and A represents a behavior that B relies on, and C relies on B, and D on C, then one method call to an instance of D might result in 4 dereferences just to basically "unwrap" the instance of A somewhere down the chain, and return the result of that behavior to the caller.

Instead, it's much more sane to have A, B, C, D, ... as all same-level classes in the composition hierarchy, and some kind of singleton or accessor system for gathering them. When D relies in A, it can ask for temporary access to A directly, call the method it needs, then let go of A for use by others. 

This also simplifies the process of adding behaviors: simply add an instance of a class F to the same level, and its ready to start accessing existing behaviors. 

Of course, you can't use singletons for everything. Some people rightly reject singletons altogether. You can achieve a similar effect as above by having A, B, C, D, ... referece a "parent" (entity), p, which references all of their instances. This serves the same role as the singleton without actually being a singleton. You will also inevitably get some nested composition, and that's fine, especially when the main "behavior" of a nested class is to store data.

I see many game projects organized particularly under this second principle. Both class diagrams and file folder organization, it appears some developers have taken to the "flat hierarchy," and that is a property taken from ECS.

Flat hierarchies may not be enough. We already mentioned how SQL doesn't necessarily map back to ECS cleanly, and this is the main reason why. 

Say you have an SQL system with a component table A, where A has an "a_id" field. Then there are tables B, C that relate to a_id.

This is similar to "nested composition" as I described earlier. But it's not necessarily an antipattern. If you were strictly limiting yourself to flat hierarchies, this structure would require a refactor, where if A has entity_id, a_id, B, C relate to entity_id instead of a_id. You may worry that this changes things so that you cannot add A without having to worry about adding B and C to an entity for full functionality now. 

Systems that rely on B and C as components of A now rely on entities with A, B, and C. 

Depending on your implementation, nesting may be the cleanest way to get this behavior of "add one thing, get multiple behaviors." A strong ECS will exhibit "bundles", a way to define sets of components and add them all at once. So, the object actually being added to entities would change from (A) to (A, B, C) along with this refactor.
# Conclusion
Hopefully you see now how useful ECS can be to general software development, as well as game development. ECS is a powerful architecture designed for representing diverse worlds and behaviors, and supports extensibility beyond naive OOP. It is also simple, as demonstrated by the SQL example, widely available ingame engines to varying degrees, and its techniques are applicable even where the full framework isn't implemented. So, if you're stuck on a programming project, stop thinking in terms of objects and start thinking in terms of behaviors.
