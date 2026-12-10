# Paths for Referring to an Item in the Module Tree

> **In this page:**
> - Learn how to use absolute and relative paths to find items in your module tree.
> - Understand Rust privacy rules and how to use the `pub` keyword to expose items.
> - Explore how to use `super` for relative paths and how to make structs and enums public.

To tell Rust where to find an item in a module tree, we use a **path**. This is just like using a path when you navigate files on your computer. To call a function, you must know its path.

## Two Forms of Paths

A path can take two forms:

* **Absolute path**: This is the full path starting from the crate root. 
  - For an external crate, an absolute path starts with the crate name.
  - For code in your current crate, an absolute path starts with the literal keyword `crate`.
* **Relative path**: This starts from your current module. It uses `self`, `super`, or an identifier inside the current module.

Both absolute and relative paths use one or more identifiers separated by double colons (`::`).

### Example of Absolute and Relative Paths

Let us return to our restaurant example. Suppose we want to call the `add_to_waitlist` function from the `eat_at_restaurant` function in the crate root. 

**Listing 7-3 (src/lib.rs):** *Calling the `add_to_waitlist` function using absolute and relative paths*

```rust
mod front_of_house {
    mod hosting {
        fn add_to_waitlist() {}
    }
}

pub fn eat_at_restaurant() {
    // Absolute path
    crate::front_of_house::hosting::add_to_waitlist();

    // Relative path
    front_of_house::hosting::add_to_waitlist();
}
```

*Note: This example does not compile yet.*

### Understanding the Paths in Listing 7-3

* **Absolute path**: We start with `crate` (the root of our crate). We then step through each module: `front_of_house`, then `hosting`, to reach `add_to_waitlist`. This is like using `/` in your terminal to start from the root of your filesystem.
* **Relative path**: We start directly with `front_of_house`, which is in the same module as `eat_at_restaurant`. This is like starting a path from your current folder.

### Choosing Between Absolute and Relative Paths

Should you use an absolute path or a relative path? The choice depends on your project. Think about how you might move your code later:
* If you move item definition code separately from the code that uses it, relative paths are often easier.
* If you move code definitions and item calls independently, absolute paths are better. 
* In general, we prefer absolute paths because we usually want to move code definitions and function calls independently.

## Rust Privacy Rules

If you try to build the code in Listing 7-3, the compiler gives errors. 

**Listing 7-4:** *Compiler errors from building the code in Listing 7-3*

```console
$ cargo build
   Compiling restaurant v0.1.0 (file:///projects/restaurant)
error[E0603]: module `hosting` is private
 --> src/lib.rs:9:28
  |
9 |     crate::front_of_house::hosting::add_to_waitlist();
  |                            ^^^^^^^  --------------- function `add_to_waitlist` is not publicly re-exported
  |                            |
  |                            private module
  |
note: the module `hosting` is defined here
 --> src/lib.rs:2:5
  |
2 |     mod hosting {
  |     ^^^^^^^^^^^

error[E0603]: module `hosting` is private
  --> src/lib.rs:12:21
   |
12 |     front_of_house::hosting::add_to_waitlist();
   |                     ^^^^^^^  --------------- function `add_to_waitlist` is not publicly re-exported
   |                     |
   |                     private module
   |
note: the module `hosting` is defined here
  --> src/lib.rs:2:5
   |
  2 |     mod hosting {
    |     ^^^^^^^^^^^

For more information about this error, try `rustc --explain E0603`.
error: could not compile `restaurant` (lib) due to 2 previous errors
```

### Why Do These Errors Happen?

The error messages state that the module `hosting` is private. 

In Rust, all items (functions, methods, structs, enums, modules, and constants) are private by default. Parent modules cannot use private items inside child modules. However, child modules *can* use items in their ancestor modules.

Think of privacy like a restaurant:
* What happens in the back office is private from restaurant customers.
* But managers can see and do everything in the restaurant they operate.

Rust enforces this rule so that hiding inner details is the default. This lets you change inner code without breaking outer code. 

## Exposing Paths with the `pub` Keyword

If you want outer modules to access inner code, you must use the `pub` keyword to make items public.

Let us make the `hosting` module public as shown in Listing 7-5.

**Listing 7-5 (src/lib.rs):** *Declaring the `hosting` module as `pub` to use it from `eat_at_restaurant`*

```rust
mod front_of_house {
    pub mod hosting {
        fn add_to_waitlist() {}
    }
}

// -- snip --
```

*Note: This example does not compile yet.*

### New Compiler Errors

Even after making `hosting` public, the code still fails to compile.

**Listing 7-6:** *Compiler errors from building the code in Listing 7-5*

```console
$ cargo build
   Compiling restaurant v0.1.0 (file:///projects/restaurant)
error[E0603]: function `add_to_waitlist` is private
  --> src/lib.rs:10:37
   |
10 |     crate::front_of_house::hosting::add_to_waitlist();
   |                                     ^^^^^^^^^^^^^^^ private function
   |
note: the function `add_to_waitlist` is defined here
  --> src/lib.rs:3:9
   |
 3 |         fn add_to_waitlist() {}
   |         ^^^^^^^^^^^^^^^^^^^^

error[E0603]: function `add_to_waitlist` is private
  --> src/lib.rs:13:30
   |
 13 |     front_of_house::hosting::add_to_waitlist();
    |                              ^^^^^^^^^^^^^^^ private function
    |
note: the function `add_to_waitlist` is defined here
  --> src/lib.rs:3:9
   |
 3 |         fn add_to_waitlist() {}
   |         ^^^^^^^^^^^^^^^^^^^^

For more information about this error, try `rustc --explain E0603`.
error: could not compile `restaurant` (lib) due to 2 previous errors
```

### Why Did This Happen?

Adding `pub` in front of `mod hosting` makes the module public. But the **contents** of `hosting` remain private. Making a module public does not automatically make its inner contents public.

To fix this, we must also make the `add_to_waitlist` function public using the `pub` keyword.

**Listing 7-7 (src/lib.rs):** *Adding the `pub` keyword to `mod hosting` and `fn add_to_waitlist` lets us call the function from `eat_at_restaurant`.*

```rust
mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {}
    }
}

// -- snip --
```

Now the code compiles successfully! Every step in the path is visible and accessible:
1. `eat_at_restaurant` can access `front_of_house` because they are siblings in the same module.
2. `front_of_house` can access `hosting` because `hosting` is marked `pub`.
3. `hosting` can access `add_to_waitlist` because `add_to_waitlist` is marked `pub`.

> #### Best Practices for Packages with a Binary and a Library
>
> A package can contain both a binary crate root (`src/main.rs`) and a library crate root (`src/lib.rs`). 
> Typically, the binary crate contains just enough code to start an executable that calls code defined in the library crate. This allows other projects to reuse your library code.
> 
> Define your module tree in `src/lib.rs`. Then, your binary crate can use public items by starting paths with the package name. The binary crate acts as a client of your library crate, helping you design a clean public API.

## Starting Relative Paths with `super`

You can construct relative paths that begin in the parent module instead of the current module by using the `super` keyword. This is like using `..` in a filesystem path to go up one directory.

Consider Listing 7-8, where a chef fixes an incorrect order and personally delivers it.

**Listing 7-8 (src/lib.rs):** *Calling a function using a relative path starting with `super`*

```rust
fn deliver_order() {}

mod back_of_house {
    fn fix_incorrect_order() {
        cook_order();
        super::deliver_order();
    }

    fn cook_order() {}
}
```

The `fix_incorrect_order` function is inside `back_of_house`. By using `super`, we go up to the parent module to find `deliver_order`.

## Making Structs and Enums Public

You can also use `pub` with structs and enums, but there are important rules to remember.

### Making Structs Public

If you put `pub` before a struct definition, the struct becomes public. However, its fields **remain private** by default. You can choose to make individual fields public on a case-by-case basis.

**Listing 7-9 (src/lib.rs):** *A struct with some public fields and some private fields*

```rust
mod back_of_house {
    pub struct Breakfast {
        pub toast: String,
        seasonal_fruit: String,
    }

    impl Breakfast {
        pub fn summer(toast: &str) -> Breakfast {
            Breakfast {
                toast: String::from(toast),
                seasonal_fruit: String::from("peaches"),
            }
        }
    }
}

pub fn eat_at_restaurant() {
    // Order a breakfast in the summer with Rye toast.
    let mut meal = back_of_house::Breakfast::summer("Rye");
    // Change our mind about what bread we'd like.
    meal.toast = String::from("Wheat");
    println!("I'd like {} toast please", meal.toast);

    // The next line won't compile if we uncomment it; we're not allowed
    // to see or modify the seasonal fruit that comes with the meal.
    // meal.seasonal_fruit = String::from("blueberries");
}
```

Because `toast` is public, we can read and write to it. But `seasonal_fruit` is private, so outside code cannot access it.

Additionally, because a struct with private fields cannot be initialized directly from outside its module, the struct must provide a public associated function (like `summer` in Listing 7-9) to create instances.

### Making Enums Public

In contrast, when you make an enum public with `pub`, **all of its variants become public**.

**Listing 7-10 (src/lib.rs):** *Designating an enum as public makes all its variants public.*

```rust
mod back_of_house {
    pub enum Appetizer {
        Soup,
        Salad,
    }
}

pub fn eat_at_restaurant() {
    let order1 = back_of_house::Appetizer::Soup;
    let order2 = back_of_house::Appetizer::Salad;
}
```

Because `Appetizer` is public, we can freely use its `Soup` and `Salad` variants. Enums do not require marking each variant with `pub`.
