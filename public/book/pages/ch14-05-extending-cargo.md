# Extending Cargo with Custom Commands

> **In this page:**
> - How to add new subcommands to Cargo without changing Cargo itself.
> - How Cargo finds and runs custom commands named like `cargo-something`.
> - Why sharing your code on crates.io helps the Rust community.

## Adding Custom Commands to Cargo

Cargo lets you add new subcommands without modifying Cargo itself. 

If you place a binary program in your system's `$PATH` folder and name it `cargo-something`, Cargo treats it like a built-in subcommand. You can run it by typing:

```bash
cargo something
```

When you run `cargo --list`, your custom commands will appear in the list. You can also use `cargo install` to install extensions easily and run them just like built-in Cargo tools. This is a very convenient feature of Cargo's design!

## Summary: Sharing Code with Cargo

Sharing your code using Cargo and [crates.io](https://crates.io/)<!-- ignore --> is a major reason why the Rust ecosystem is so useful. 

Rust's standard library is small and stable. However, community crates are very easy to share, use, and improve over time, completely separate from the Rust language release schedule. 

If you write code that is useful to you, consider sharing it on [crates.io](https://crates.io/)<!-- ignore -->. Someone else will likely find it useful, too!
