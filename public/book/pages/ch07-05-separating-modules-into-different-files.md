# Separating Modules into Different Files

> **In this page:**
> - How to move module definitions out of the crate root into separate files.
> - How to organize nested child modules into subdirectories and files.
> - Alternative file paths (`mod.rs`) supported by Rust.

So far, all the examples in this chapter put multiple modules in a single file. As your modules grow larger, you may want to move their code into separate files. This makes your code easier to navigate and maintain.

For example, let's look at the restaurant code from earlier that had multiple modules. Instead of keeping everything in the crate root file, we will extract modules into separate files. 

In this guide, our crate root file is *src/lib.rs*. However, this exact same process works for binary crates where the crate root file is *src/main.rs*.

## Extracting a Top-Level Module into a File

First, let's extract the `front_of_house` module into its own file:
1. Remove the code inside the curly brackets for the `front_of_house` module in *src/lib.rs*.
2. Leave only the `mod front_of_house;` declaration.

*Note: This example does not compile yet until we create the file in Listing 7-22.*

**Listing 7-21 (src/lib.rs):** *Declaring the `front_of_house` module whose body will be in *src/front_of_house.rs**

```rust
mod front_of_house;

pub use crate::front_of_house::hosting;

pub fn eat_at_restaurant() {
    hosting::add_to_waitlist();
}
```

Next, place the code that was previously inside the curly brackets into a new file named *src/front_of_house.rs*. The Rust compiler knows to look in this file because it finds the `mod front_of_house;` declaration in the crate root.

**Listing 7-22 (src/front_of_house.rs):** *Definitions inside the `front_of_house` module in *src/front_of_house.rs**

*Note: This example does not compile on its own.*

```rust
pub mod hosting {
    pub fn add_to_waitlist() {}
}
```

### Important Rule About `mod`

You only need to load a file using a `mod` declaration **once** in your module tree. 

Once the compiler knows the file is part of the project (and knows where it sits in the module tree based on where you put the `mod` statement), other files in your project should refer to that code using a path. 

In other words, the `mod` keyword is **not** an "include" operation like you might have seen in older programming languages. For more details, see the [Paths for Referring to an Item in the Module Tree](ch07-03-paths-for-referring-to-an-item-in-the-module-tree.html) section.

## Extracting Submodules into Subdirectories

Next, let's extract the `hosting` module into its own file. 

This process is slightly different because `hosting` is a child module of `front_of_house`, not a direct child of the root module. Because `hosting` is nested, we place its file inside a new directory named after its ancestor module: *src/front_of_house/*.

To start moving `hosting`:
1. Change *src/front_of_house.rs* to contain only the declaration of the `hosting` module.

**Listing (src/front_of_house.rs):** *Declaring the `hosting` submodule*

*Note: This example does not compile on its own.*

```rust
pub mod hosting;
```

2. Create a new directory named *src/front_of_house/* and inside it, create a file named *hosting.rs*.
3. Put the definitions of the `hosting` module inside *src/front_of_house/hosting.rs*.

**Listing (src/front_of_house/hosting.rs):** *Definitions inside the `hosting` submodule*

*Note: This example does not compile on its own.*

```rust
pub fn add_to_waitlist() {}
```

If we instead placed *hosting.rs* directly in the *src* directory, the compiler would expect `hosting` to be declared directly in the crate root, rather than as a child of `front_of_house`. 

Rust's file-matching rules ensure that your directory and file structure mirrors your module tree.

## Alternate File Paths (`mod.rs`)

So far, we have covered the most idiomatic file paths used by the Rust compiler. However, Rust also supports an older style of file naming.

For a module named `front_of_house` declared in the crate root, the compiler looks in:
- *src/front_of_house.rs* (the modern, recommended style we covered)
- *src/front_of_house/mod.rs* (an older style, which is still fully supported)

For a module named `hosting` inside `front_of_house`, the compiler looks in:
- *src/front_of_house/hosting.rs* (the modern style we covered)
- *src/front_of_house/hosting/mod.rs* (an older style, which is still fully supported)

> [!CAUTION]
> If you use both file styles for the same module in your project, the compiler will return an error. While mixing styles across *different* modules is allowed, it can easily confuse people navigating your project.

The main drawback of using *mod.rs* files is that your editor tabs can fill up with many files all named *mod.rs*, making it hard to know which file is which.

## Summary

We successfully moved each module's code to a separate file without changing the module tree. 

The function calls in `eat_at_restaurant` still work without any modification, even though their definitions now live in separate files. This technique allows you to keep your codebase clean as individual modules grow in size.

Remember that the `pub use crate::front_of_house::hosting` statement in *src/lib.rs* did not change. The `use` keyword does not control which files get compiled; only the `mod` keyword declares modules, prompting Rust to look for a file with the same name.

## Chapter Summary

- Rust lets you split packages into multiple crates and crates into modules.
- You can reference items across modules using absolute or relative paths.
- You can bring paths into scope using the `use` keyword to shorten repetitive paths.
- Module items are private by default; you can make them public using the `pub` keyword.

In the next chapter, we will explore collection data structures in the standard library that you can use in your cleanly organized code.
