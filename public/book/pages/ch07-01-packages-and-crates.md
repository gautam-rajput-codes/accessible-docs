# Packages and Crates

> **In this page:**
> - What crates are (binary vs. library crates) and what a crate root is.
> - What packages are and how they bundle crates together using `Cargo.toml`.
> - How Cargo uses directory structures like `src/main.rs` and `src/lib.rs` to build crates.

The first parts of the module system we will cover are packages and crates.

## What is a Crate?

A **crate** is the smallest block of code that the Rust compiler looks at. 

Even if you run `rustc` directly on a single source file (instead of using Cargo), the compiler considers that file to be a crate. Crates can contain modules. These modules can be defined in other files that get compiled together with the crate.

A crate can be one of two forms:
1. **Binary crate**
2. **Library crate**

### Binary Crates

**Binary crates** are programs that you can compile into an executable program you can run. 

Examples include command-line tools or servers. 

Every binary crate must have a function named `main`. This function defines what happens when the program runs. All the crates we have created so far are binary crates.

### Library Crates

**Library crates** do not have a `main` function. They do not compile into an executable.

Instead, they define features and logic intended to be shared with multiple projects. For example, the `rand` crate provides code to generate random numbers. 

When Rust developers say "crate," they often mean a library crate. They use "crate" interchangeably with the general programming concept of a "library."

### The Crate Root

The **crate root** is a source file that the Rust compiler starts reading from. It forms the root module of your crate. 

## What is a Package?

A **package** is a bundle of one or more crates that provides a set of features. 

A package contains a `Cargo.toml` file. This file describes how to build those crates. 

For example, Cargo itself is a package. It contains:
- A binary crate for the command-line tool you use to build your code.
- A library crate that the binary crate depends on. 

Other projects can also depend on that Cargo library crate to use the same logic.

### Package Rules

- A package can contain as many binary crates as you like.
- A package can contain **at most one** library crate.
- A package must contain **at least one** crate (either a library or a binary).

## Creating a Package with Cargo

Let’s look at what happens when we create a package. 

First, we run the command `cargo new my-project`:

```console
$ cargo new my-project
     Created binary (application) `my-project` package
$ ls my-project
Cargo.toml
src
$ ls my-project/src
main.rs
```

After we run `cargo new my-project`, we can use `ls` to see what Cargo created. 

Inside the `my-project` directory, we find:
- A `Cargo.toml` file, which makes it a package.
- A `src` directory containing `main.rs`.

Open `Cargo.toml` in your text editor. Notice that there is no mention of `src/main.rs`. 

Cargo follows a convention:
- `src/main.rs` is automatically the crate root of a binary crate. The crate has the same name as the package.
- If the package contains `src/lib.rs`, it contains a library crate with the same name as the package, and `src/lib.rs` is its crate root.

Cargo passes these crate root files to `rustc` to build the library or binary.

## Summary of File Layouts

- A package with only `src/main.rs` contains a single binary crate named `my-project`.
- A package with both `src/main.rs` and `src/lib.rs` contains two crates: a binary crate and a library crate, both sharing the package name.
- A package can have multiple binary crates by placing files inside the `src/bin` directory. Each file inside `src/bin` becomes a separate binary crate.
