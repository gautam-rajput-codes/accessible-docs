# E - Editions

> **In this page:**
> - What Rust editions are and why they exist alongside regular releases.
> - How editions help active users, new users, and Rust developers.
> - How different editions work together and how to use them in Cargo.

## What is a Rust Edition?

In Chapter 1, you saw that `cargo new` adds a small piece of metadata to your _Cargo.toml_ file. This appendix explains what that means.

The Rust language and compiler release updates every six weeks. This gives users a steady stream of new features. 

Other languages make big changes less often. Rust releases small updates frequently. Over time, these tiny changes add up. 

Every three years or so, the Rust team releases a new Rust **edition**. Each edition groups recent features into a clear package with updated documentation and tools. New editions arrive as part of the normal six-week release process.

## Why Editions Matter

Editions serve different purposes for different people:

* **For active users:** An edition gathers small changes into an easy-to-understand package.
* **For non-users:** An edition highlights major improvements, which might make Rust worth another look.
* **For Rust developers:** An edition provides a clear rallying point for the whole project.

## Available Editions

At the time of writing, four Rust editions are available:
* Rust 2015
* Rust 2018
* Rust 2021
* Rust 2024

This book is written using **Rust 2024** edition idioms.

## Setting the Edition in Cargo

The `edition` key in _Cargo.toml_ tells the compiler which edition to use for your code. If this key is missing, Rust uses `2015` by default to maintain backward compatibility.

Each project can choose to use an edition other than the default 2015 edition. 

Editions can contain incompatible changes, such as a new keyword that conflicts with names in your code. However, your code will keep compiling when you upgrade the compiler version unless you explicitly opt in to those changes.

## Mixing Different Editions

All Rust compiler versions support any edition that existed before that compiler was released. They can also link crates of different editions together. 

Edition changes only affect how the compiler reads your code initially. 

* If you use **Rust 2015** and your dependency uses **Rust 2018**, your project will compile and use that dependency.
* The opposite works too: if your project uses **Rust 2018** and a dependency uses **Rust 2015**, it works.

## Features Across Editions

Most features are available on all editions. Developers using any Rust edition will see improvements with every new stable release. 

However, some features—mainly new keywords—are only available in later editions. You must switch editions if you want to use those features.

## Learn More

For more details, see [_The Rust Edition Guide_][edition-guide]. 

This complete book explains the differences between editions. It also shows how to automatically upgrade your code to a new edition using `cargo fix`.

[edition-guide]: https://doc.rust-lang.org/stable/edition-guide
