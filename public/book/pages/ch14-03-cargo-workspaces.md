# Cargo Workspaces

> **In this page:**
> - How to group multiple related packages into a single Cargo workspace to share a target directory and `Cargo.lock`.
> - How to set up dependencies between workspace packages and use external dependencies like `rand`.
> - How to run tests and manage builds across multiple crates in a workspace.

As your Rust projects grow, you might want to split your library code into multiple smaller library crates. Cargo offers a feature called **workspaces** to help you manage multiple related packages that you develop together.

## What is a Workspace?

A **workspace** is a set of packages that share:
- The same `Cargo.lock` file.
- The same output `target` directory.

Let’s build a sample workspace to see how it works. We will create a workspace that contains one binary crate and two library crates:
- The binary crate will provide the main program.
- One library will provide an `add_one` function.
- Another library will provide an `add_two` function.

### Step 1: Create the Workspace Directory and Configuration

First, create a new directory for the workspace and move into it:

```console
$ mkdir add
$ cd add
```

Next, create a `Cargo.toml` file in the `add` directory. This file configures the entire workspace. It does not have a `[package]` section. Instead, it starts with a `[workspace]` section and sets the dependency resolver version to `"3"`:

**Filename:** `Cargo.toml`

```toml
[workspace]
resolver = "3"
```

### Step 2: Create the First Package in the Workspace

Now, create the `adder` binary crate by running `cargo new` inside the `add` directory:

```console
$ cargo new adder
     Created binary (application) `adder` package
      Adding `adder` as member of workspace at `file:///projects/add`
```

Running `cargo new` inside a workspace automatically adds the new package to the `members` list in the root `Cargo.toml`:

```toml
[workspace]
resolver = "3"
members = ["adder"]
```

If you run `cargo build` now, Cargo creates a single `target` directory at the top level of the workspace. The directory structure looks like this:

```text
├── Cargo.lock
├── Cargo.toml
├── adder
│   ├── Cargo.toml
│   └── src
│       └── main.rs
└── target
```

**Why share a target directory?**
Because the crates in a workspace depend on each other, sharing one top-level `target` directory avoids unnecessary rebuilding. If each crate had its own target directory, Cargo would have to recompile crates repeatedly.

---

## Creating the Second Package (`add_one`)

Next, let's create a library crate named `add_one`:

```console
$ cargo new add_one --lib
     Created library `add_one` package
      Adding `add_one` as member of workspace at `file:///projects/add`
```

The top-level `Cargo.toml` now includes `add_one` in its `members` list:

**Filename:** `Cargo.toml`

```toml
[workspace]
resolver = "3"
members = ["adder", "add_one"]
```

Your `add` directory now contains:

```text
├── Cargo.lock
├── Cargo.toml
├── add_one
│   ├── Cargo.toml
│   └── src
│       └── lib.rs
├── adder
│   ├── Cargo.toml
│   └── src
│       └── main.rs
└── target
```

### Adding Code to `add_one`

Open `add_one/src/lib.rs` and add the `add_one` function:

**Filename:** `add_one/src/lib.rs`

```rust
pub fn add_one(x: i32) -> i32 {
    x + 1
}
```

### Linking `adder` to `add_one`

Cargo does not assume that workspace crates depend on each other automatically. You must declare dependencies explicitly.

To let the `adder` binary use the `add_one` library, add a path dependency in `adder/Cargo.toml`:

**Filename:** `adder/Cargo.toml`

```toml
[dependencies]
add_one = { path = "../add_one" }
```

Next, open `adder/src/main.rs` and update the `main` function to call `add_one::add_one`.

**Listing 14-7 (adder/src/main.rs):** *Using the `add_one` library crate from the `adder` crate*

```rust
fn main() {
    let num = 10;
    println!("Hello, world! {num} plus one is {}!", add_one::add_one(num));
}
```
*Note: This example demonstrates how to call the function from another crate in the workspace.*

### Building and Running the Workspace

Build the entire workspace from the top-level `add` directory:

```console
$ cargo build
   Compiling add_one v0.1.0 (file:///projects/add/add_one)
   Compiling adder v0.1.0 (file:///projects/add/adder)
     Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.22s
```

To run the binary crate, use `cargo run` with the `-p` (package) flag:

```console
$ cargo run -p adder
     Finished `dev5` profile [unoptimized + debuginfo] target(s) in 0.00s
     Running `target/debug/adder`
Hello, world! 10 plus one is 11!
```

---

## Depending on an External Package

A workspace shares a single `Cargo.lock` file at the top level. This ensures that every crate in the workspace uses the exact same version of every dependency.

For example, if we want to use the `rand` crate in `add_one`, we add it to `add_one/Cargo.toml`:

**Filename:** `add_one/Cargo.toml`

```toml
[dependencies]
rand = "0.10.1"
```

If you add `use rand;` to `add_one/src/lib.rs` and run `cargo build`, Cargo downloads and compiles `rand`:

```console
$ cargo build
    Updating crates.io index
  Downloaded rand v0.10.1
   --snip--
   Compiling rand v0.10.1
   Compiling add_one v0.1.0 (file:///projects/add/add_one)
warning: unused import: `rand`
 --> add_one/src/lib.rs:1:5
  |
1 | use rand;
  |     ^^^^
  |
  = note: `#[warn(unused_imports)]` (part of `#[warn(unused)]`) on by default

warning: `add_one` (lib) generated 1 warning (run `cargo fix --lib -p add_one` to apply 1 suggestion)
   Compiling adder v0.1.0 (file:///projects/add/adder)
     Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.95s
```

### Declaring External Dependencies per Crate

Even though `rand` is downloaded for the workspace, other crates cannot use it unless they also declare it in their own `Cargo.toml`. 

If you try to use `rand` in `adder/src/main.rs` without adding it to `adder/Cargo.toml`, Cargo will return an error:

```console
$ cargo build
  --snip--
   Compiling adder v0.1.0 (file:///projects/add/adder)
error[E0432]: unresolved import `rand`
 --> adder/src/main.rs:2:5
  |
2 | use rand;
  |     ^^^^ no external crate `rand`
```

To fix this, add `rand` to `adder/Cargo.toml` as well. Cargo will ensure both crates use the exact same version of `rand` without downloading duplicate copies.

---

## Adding Tests to a Workspace

You can run tests across all crates in a workspace at once. First, let's add a unit test to `add_one/src/lib.rs`:

**Filename:** `add_one/src/lib.rs`

```rust
pub fn add_one(x: i32) -> i32 {
    x + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() {
        assert_eq!(3, add_one(2));
    }
}
```

Now, run `cargo test` in the top-level `add` directory to test every crate in the workspace:

```console
$ cargo test
   Compiling add_one v0.1.0 (file:///projects/add/add_one)
   Compiling adder v0.1.0 (file:///projects/add/adder)
     Finished `test` profile [unoptimized + debuginfo] target(s) in 0.20s
      Running unittests src/lib.rs (target/debug/deps/add_one-93c49ee75dc46543)

running 1 test
test tests::it_works ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

      Running unittests src/main.rs (target/debug/deps/adder-3a47283c568d2b6a)

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

   Doc-tests add_one

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

### Testing a Specific Crate

To test only a single crate in the workspace, use the `-p` flag with `cargo test`:

```console
$ cargo test -p add_one
     Finished `test` profile [unoptimized + debuginfo] target(s) in 0.00s
      Running unittests src/lib.rs (target/debug/deps/add_one-93c49ee75dc46543)

running 1 test
test tests::it_works ... ok

test result: ok. 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

### Publishing Workspace Crates

If you publish workspace crates to [crates.io](https://crates.io/), you must publish each crate individually. You can publish a specific crate using `cargo publish -p <crate-name>`.

---

## Conclusion

As your Rust projects grow, using a workspace helps you break code down into smaller, manageable components while keeping dependencies and builds coordinated across all your packages.
