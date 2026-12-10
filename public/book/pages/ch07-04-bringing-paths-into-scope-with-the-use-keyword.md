# Bringing Paths Into Scope with the `use` Keyword

> **In this page:**
> - How to use the `use` keyword to create shortcuts for paths and avoid repetition.
> - Idiomatic rules for bringing modules, functions, structs, and enums into scope.
> - Advanced features: renaming with `as`, re-exporting with `pub use`, nested paths, and the glob operator.

Writing out full paths every time you want to call a function can feel inconvenient and repetitive. 

In previous examples, whenever we wanted to call `add_to_waitlist`, we had to specify `front_of_house` and `hosting` every time. 

Fortunately, Rust provides a shortcut: we can use the `use` keyword once to bring a path into scope, and then use the shorter name everywhere else.

## Bringing a Module into Scope with `use`

In Listing 7-11, we bring the `crate::front_of_house::hosting` module into the scope of the `eat_at_restaurant` function. This lets us call `hosting::add_to_waitlist()` directly.

**Listing 7-11 (src/lib.rs):** *Bringing a module into scope with `use`*

```rust
mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {}
    }
}

use crate::front_of_house::hosting;

pub fn eat_at_restaurant() {
    hosting::add_to_waitlist();
}
```

Adding `use` and a path is similar to creating a symbolic link in a filesystem. 

By adding `use crate::front_of_house::hosting` at the crate root, `hosting` becomes a valid name in that scope, just as if the `hosting` module had been defined there. 

Note that privacy rules still apply to paths brought into scope with `use`.

### `use` Only Applies to Its Current Scope

A `use` shortcut only works inside the specific scope where it is written. 

Listing 7-12 moves `eat_at_restaurant` into a new child module named `customer`. Because `customer` is a different scope than the `use` statement, the function body will not compile.

**Listing 7-12 (src/lib.rs):** *A `use` statement only applies in the scope it’s in.*

*Note: This example does not compile yet.*

```rust
mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {}
    }
}

use crate::front_of_house::hosting;

mod customer {
    pub fn eat_at_restaurant() {
        hosting::add_to_waitlist();
    }
}
```

The compiler error shows that the shortcut no longer applies inside the `customer` module:

```console
$ cargo build
   Compiling restaurant v0.1.0 (file:///projects/restaurant)
error[E0433]: cannot find module or crate `hosting` in this scope
  --> src/lib.rs:11:9
   |
11 |         hosting::add_to_waitlist();
   |         ^^^^^^^ use of unresolved module or unlinked crate `hosting`
   |
   = help: if you wanted to use a crate named `hosting`, use `cargo add hosting` to add it to your `Cargo.toml`
help: consider importing this module through its public re-export
   |
10 +     use crate::hosting;
   |

warning: unused import: `crate::front_of_house::hosting`
 --> src/lib.rs:7:5
  |
7 | use crate::front_of_house::hosting;
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  |
  = note: `#[warn(unused_imports)]` (part of `#[warn(unused)]`) on by default

For more information about this error, try `rustc --explain E0433`.
warning: `restaurant` (lib) generated 1 warning
error: could not compile `restaurant` (lib) due to 1 previous error; 1 warning emitted
```

The compiler also warns that the `use` statement is unused in its scope. 

To fix this, you can move the `use` statement inside the `customer` module, or reference the shortcut using `super::hosting` within the child `customer` module.

## Creating Idiomatic `use` Paths

You might wonder why we wrote `use crate::front_of_house::hosting` and then called `hosting::add_to_waitlist()`, rather than bringing the function itself all the way into scope as shown in Listing 7-13.

**Listing 7-13 (src/lib.rs):** *Bringing the `add_to_waitlist` function into scope with `use`, which is unidiomatic*

```rust
mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {}
    }
}

use crate::front_of_house::hosting::add_to_waitlist;

pub fn eat_at_restaurant() {
    add_to_waitlist();
}
```

Both Listing 7-11 and Listing 7-13 accomplish the same task, but Listing 7-11 is the **idiomatic** (standard) way to bring a function into scope. 

Bringing the function's parent module into scope means you must specify the parent module when calling the function (`hosting::add_to_waitlist()`). This makes it clear that the function is not defined locally, while still minimizing repetition. Listing 7-13 makes it unclear where `add_to_waitlist` is defined.

### Idioms for Structs and Enums

When bringing in structs, enums, and other items, it is idiomatic to specify the full path. 

Listing 7-14 shows the idiomatic way to bring the standard library's `HashMap` struct into scope.

**Listing 7-14 (src/main.rs):** *Bringing `HashMap` into scope in an idiomatic way*

```rust
use std::collections::HashMap;

fn main() {
    let mut map = HashMap::new();
    map.insert(1, 2);
}
```

There is no strict technical reason for this rule; it is simply the convention that the Rust community has adopted.

### Handling Items with the Same Name

The exception to this idiom occurs when you bring two items with the same name into scope, because Rust does not allow name conflicts. 

Listing 7-15 shows how to bring two different `Result` types into scope by using their parent modules.

**Listing 7-15 (src/lib.rs):** *Bringing two types with the same name into the same scope requires using their parent modules.*

```rust
use std::fmt;
use std::io;

fn function1() -> fmt::Result {
    // --snip--
}

fn function2() -> io::Result<()> {
    // --snip--
}
```

Using the parent modules (`fmt::Result` and `io::Result`) clearly distinguishes the two types.

## Providing New Names with the `as` Keyword

There is another solution when bringing two types of the same name into scope: you can use the `as` keyword to give a type a new local name, called an **alias**.

Listing 7-16 shows how to rename `std::io::Result` using `as`.

**Listing 7-16 (src/lib.rs):** *Renaming a type when it’s brought into scope with the `as` keyword*

```rust
use std::fmt::Result;
use std::io::Result as IoResult;

fn function1() -> Result {
    // --snip--
}

fn function2() -> IoResult<()> {
    // --snip--
}
```

By naming `std::io::Result` as `IoResult`, we avoid any conflict with `std::fmt::Result`. Both Listing 7-15 and Listing 7-16 are considered idiomatic.

## Re-exporting Names with `pub use`

When you bring a name into scope with `use`, that name is private to your scope. 

To let external code refer to that name as if it were defined in your scope, combine `pub` and `use`. This technique is called **re-exporting**.

Listing 7-17 changes `use` to `pub use`.

**Listing 7-17 (src/lib.rs):** *Making a name available for any code to use from a new scope with `pub use`*

```rust
mod front_of_house {
    pub mod hosting {
        pub fn add_to_waitlist() {}
    }
}

pub use crate::front_of_house::hosting;

pub fn eat_at_restaurant() {
    hosting::add_to_waitlist();
}
```

Before this change, external code had to call `add_to_waitlist` using `restaurant::front_of_house::hosting::add_to_waitlist()`. 

Because `pub use` re-exports the `hosting` module from the root, external code can now use the shorter path: `restaurant::hosting::add_to_waitlist()`.

Re-exporting is useful when your internal code structure differs from how users think about your library. For instance, restaurant staff think in terms of "front of house" and "back of house," but customers do not. `pub use` lets you maintain a well-organized internal codebase while exposing a different public API.

## Using External Packages

In Chapter 2, we used an external package called `rand` to generate random numbers. To use `rand`, we added this line to _Cargo.toml_:

**Listing (Cargo.toml):**

```toml
rand = "0.10.1"
```

Adding `rand` as a dependency tells Cargo to download `rand` and its dependencies from [crates.io](https://crates.io/). 

Then, we bring items from `rand` into scope using `use`:

```rust
use rand::prelude::*;

fn main() {
    let secret_number = rand::rng().random_range(1..=100);
}
```

### The Standard Library (`std`)

The standard library (`std`) is also an external crate relative to your package. 

Because `std` is shipped with Rust, you do not need to change _Cargo.toml_ to include it. However, you still use `use` to bring items from `std` into scope, such as:

```rust
use std::collections::HashMap;
```

This is an absolute path starting with `std`.

## Using Nested Paths to Clean Up `use` Lists

When you use multiple items from the same crate or module, writing a separate `use` statement for each item takes up a lot of vertical space. 

For example, in Chapter 2 we had these two `use` statements:

**Listing (src/main.rs):**

```rust
// --snip--
use std::cmp::Ordering;
use std::io;
// --snip--
```

Instead, you can use **nested paths** to bring these items into scope in a single line. 

Specify the common part of the path, followed by `::`, and wrap the differing parts in curly brackets `{}`.

**Listing 7-18 (src/main.rs):** *Specifying a nested path to bring multiple items with the same prefix into scope*

```rust
// --snip--
use std::{cmp::Ordering, io};
// --snip--
```

You can use nested paths at any level. For example, if you have two statements where one is a subpath of the other:

**Listing 7-19 (src/lib.rs):** *Two `use` statements where one is a subpath of the other*

```rust
use std::io;
use std::io::Write;
```

You can combine them using `self` inside the nested path:

**Listing 7-20 (src/lib.rs):** *Combining the paths in Listing 7-19 into one `use` statement*

```rust
use std::io::{self, Write};
```

This line brings both `std::io` and `std::io::Write` into scope.

## Importing Items with the Glob Operator

If you want to bring **all** public items defined in a path into scope, use the `*` glob operator:

```rust
use std::collections::*;
```

This brings every public item defined in `std::collections` into the current scope. 

**Be careful when using the glob operator!** Glob can make it harder to tell which names are in scope and where a name was defined. Furthermore, if the dependency updates and adds a new definition with the same name as one of your items, it can lead to name conflicts and compiler errors.

The glob operator is frequently used during testing to bring everything under test into the `tests` module, and is also used as part of the prelude pattern.
