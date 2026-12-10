# Customizing Builds with Release Profiles

> **In this page:**
> - What release profiles are and how Cargo uses them (`dev` vs `release`).
> - How default settings like `opt-level` affect compile time and code speed.
> - How to customize profile settings in your project's `Cargo.toml` file.

In Rust, **release profiles** are pre-configured settings. They give you control over how the compiler builds your code. 

Cargo comes with two main profiles:
- The **`dev` profile**: Used when you run `cargo build`. It is set up for fast development.
- The **`release` profile**: Used when you run `cargo build --release`. It is set up for production-ready code.

You might have seen these profile names in your build output:

```console
$ cargo build
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.00s
$ cargo build --release
    Finished `release` profile [optimized] target(s) in 0.32s
```

## Customizing Profiles with Cargo.toml

Cargo has default settings for each profile. These apply when your project does not have a `[profile.*]` section in its `Cargo.toml` file. 

You can override these defaults by adding a `[profile.*]` section. 

For example, here are the default values for the `opt-level` setting in both profiles:

**Listing 14-1 (Cargo.toml):**
```toml
[profile.dev]
opt-level = 0

[profile.release]
opt-level = 3
```

## Understanding Optimization Levels (`opt-level`)

The `opt-level` setting controls how many optimizations Rust applies to your code. The range is from `0` to `3`.

- **More optimizations** make your program run faster, but they take longer to compile.
- **Fewer optimizations** make your program compile faster, but the final code runs slower.

### Why the Defaults Exist

- **The `dev` profile (`opt-level = 0`):** During development, you compile your code often. You want fast compilation so you can test quickly, even if the program runs a bit slower.
- **The `release` profile (`opt-level = 3`):** When you release your code to users, you compile it only once, but users run it many times. It is worth spending more time compiling so the final program runs as fast as possible.

## Overriding a Default Setting

You can change any default setting by putting a new value in your `Cargo.toml` file. 

For example, if you want a bit more optimization during development, you can set `opt-level` to `1`:

**Listing 14-2 (Cargo.toml):**
```toml
[profile.dev]
opt-level = 1
```

This overrides the default value of `0`. 

When you run `cargo build`, Cargo uses the `dev` profile defaults combined with your new `opt-level`. Cargo will apply more optimizations than usual, but fewer than a release build.

For the full list of configuration options and defaults for each profile, see [Cargo’s documentation](https://doc.rust-lang.org/cargo/reference/profiles.html).
