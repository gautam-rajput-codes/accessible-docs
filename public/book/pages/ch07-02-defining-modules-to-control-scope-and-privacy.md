<a id="defining-modules-to-control-scope-and-privacy"></a>

# Control Scope and Privacy with Modules

> **In this page:**
> - Learn how to use modules to organize your code and control privacy.
> - Use a quick-reference cheat sheet for modules, paths, `use`, and `pub`.
> - Understand module trees, nesting, parents, children, and sibling modules.

In this section, we will talk about modules and other parts of the module system:
- **Paths**: Allow you to name items.
- **The `use` keyword**: Brings a path into scope.
- **The `pub` keyword**: Makes items public.
- We will also discuss the `as` keyword, external packages, and the glob operator.

---

## Modules Cheat Sheet

Before we get to the details of modules and paths, here is a quick reference guide. You can use this as a reminder of how modules, paths, `use`, and `pub` work in the compiler and how developers organize code.

- **Start from the crate root**: When compiling a crate, the compiler first looks in the crate root file (usually `src/lib.rs` for a library crate and `src/main.rs` for a binary crate).
- **Declaring modules**: In the crate root file, you can declare new modules. For example, declaring a `garden` module with `mod garden;`. The compiler looks for the module's code in:
  - Inline, within curly brackets that replace the semicolon after `mod garden`.
  - In the file `src/garden.rs`.
  - In the file `src/garden/mod.rs`.
- **Declaring submodules**: In any file other than the crate root, you can declare submodules. For example, declaring `mod vegetables;` in `src/garden.rs`. The compiler looks for the submodule's code within the parent module's directory:
  - Inline, directly following `mod vegetables`, within curly brackets instead of a semicolon.
  - In the file `src/garden/vegetables.rs`.
  - In the file `src/garden/vegetables/mod.rs`.
- **Paths to code in modules**: Once a module is part of your crate, you can refer to code in that module from anywhere else in that same crate using a path (if privacy rules allow). For example, an `Asparagus` type in the garden vegetables module is found at `crate::garden::vegetables::Asparagus`.
- **Private vs. public**: Code within a module is private from its parent modules by default. To make a module public, declare it with `pub mod` instead of `mod`. To make items within a public module public, put `pub` before their declarations.
- **The `use` keyword**: Within a scope, the `use` keyword creates shortcuts to items to reduce long paths. For example, `use crate::garden::vegetables::Asparagus;` lets you write just `Asparagus` in that scope.

### Example: The Backyard Crate

Here is an example binary crate named `backyard` that illustrates these rules. Its directory contains these files and directories:

```text
backyard
├── Cargo.lock
├── Cargo.toml
└── src
    ├── garden
    │   └── vegetables.rs
    ├── garden.rs
    └── main.rs
```

The crate root file is `src/main.rs`:

**Listing (src/main.rs):**
```rust
use crate::garden::vegetables::Asparagus;

pub mod garden;

fn main() {
    let plant = Asparagus {};
    println!("I'm growing {plant:?}!");
}
```
*Note: This example uses ignore/noplayground flags in the original book.*

The line `pub mod garden;` tells the compiler to include the code found in `src/garden.rs`:

**Listing (src/garden.rs):**
```rust
pub mod vegetables;
```

Here, `pub mod vegetables;` includes the code in `src/garden/vegetables.rs`:

**Listing (src/garden/vegetables.rs):**
```rust
#[derive(Debug)]
pub struct Asparagus {}
```

Now let's explore these rules in detail with another example.

---

## Grouping Related Code in Modules

**Modules** help us organize code within a crate for readability and easy reuse. 

Modules also control **privacy**. Code within a module is private by default. Private items are internal details that outside code cannot use. We can choose to make modules and their items public so external code can depend on them.

### Restaurant Example

Let's write a library crate that acts like a restaurant. We will define function signatures but leave their bodies empty to focus on code organization.

Restaurants have different areas:
- **Front of house**: Where customers are, hosts seat people, servers take orders and payments, and bartenders make drinks.
- **Back of house**: Where chefs and cooks work in the kitchen, dishwashers clean, and managers do administrative work.

To structure our crate this way, we organize functions into nested modules. Create a new library named `restaurant` by running `cargo new restaurant --lib`. Then, add the code in **Listing 7-1** to `src/lib.rs`.

**Listing 7-1 (src/lib.rs):** *A `front_of_house` module containing other modules that then contain functions*
```rust
mod front_of_house {
    mod hosting {
        fn add_to_waitlist() {}

        fn seat_at_table() {}
    }

    mod serving {
        fn take_order() {}

        fn serve_order() {}

        fn take_payment() {}
    }
}
```

### How Modules Work

We define a module using the `mod` keyword followed by its name (like `front_of_house`). The module body goes inside curly brackets `{}`.

Inside modules, we can place:
- Other modules (like `hosting` and `serving` inside `front_of_house`).
- Other items, such as structs, enums, constants, traits, and functions.

Using modules groups related code together. Programmers can navigate code by groups rather than reading every definition, making it much easier to find relevant code and know where to add new features.

### The Module Tree

Earlier, we learned that `src/main.rs` and `src/lib.rs` are called **crate roots**. 
The contents of either file form a module named `crate` at the root of the crate's module structure, known as the **module tree**.

**Listing 7-2:** *The module tree for the code in Listing 7-1*
```text
crate
 └── front_of_house
     ├── hosting
     │   ├── add_to_waitlist
     │   └── seat_at_table
     └── serving
         ├── take_order
         ├── serve_order
         └── take_payment
```

### Module Relationships

This tree shows how modules nest inside each other:
- `hosting` nests inside `front_of_house`.
- **Siblings**: Modules defined in the same parent module. For example, `hosting` and `serving` are siblings inside `front_of_house`.
- **Child and Parent**: If module A is inside module B, module A is the **child** of module B, and module B is the **parent** of module A.
- **Root**: The entire module tree is rooted under an implicit module named `crate`.

This module tree is very similar to a computer's filesystem directory tree! Just like directories organize files on your computer, modules organize your code in Rust.
