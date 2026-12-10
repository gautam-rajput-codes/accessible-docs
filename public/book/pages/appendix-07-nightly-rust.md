# G - How Rust is Made and “Nightly Rust”

> **In this page:**
> - How Rust balances code stability with continuous innovation (Stability Without Stagnation).
> - How the three release channels work (Nightly, Beta, and Stable) using a train schedule model.
> - How to use `rustup` to manage toolchains and try out unstable features.

This appendix explains how Rust is made and how that affects you as a developer.

## Stability Without Stagnation

Rust cares a lot about code stability. The Rust team wants Rust to be a rock-solid foundation that you can build on. If things were constantly changing, that would be impossible. 

At the same time, the team needs to experiment with new features. If they cannot test new ideas, they might not find important flaws until after release, when changing things becomes much harder.

To solve this problem, Rust uses a principle called **“stability without stagnation”**. 

The guiding rule is simple: **You should never fear upgrading to a new version of stable Rust.** 

Every upgrade should be painless. At the same time, each upgrade brings you new features, fewer bugs, and faster compile times.

## Release Channels and Riding the Trains

Rust development operates on a **train schedule**. All new development happens in the main branch of the Rust code repository. 

Releases follow a software release train model. There are three **release channels** for Rust:

- **Nightly**
- **Beta**
- **Stable**

Most Rust developers use the stable channel. Developers who want to try out experimental new features may use the nightly or beta channels.

### How the Train Schedule Works

Let’s look at how this process works. 

1. **Nightly builds:** Every single day, new code is added to the main branch. Each night, an automated system builds a new **nightly** version of Rust. Every day is a release day. 
2. **Beta branches:** Every six weeks, a new **beta** branch splits off from the nightly branch. 
3. **Stable releases:** Six weeks after a beta branch starts, it becomes the new **stable** release. 

This model is called a "train model" because every six weeks, a release "leaves the station" and takes a journey through the beta channel before arriving as a stable release.

Releases happen every six weeks like clockwork. If you miss a feature in one release, you do not have to worry. Another release is coming in just a short time! This reduces the pressure to rush unpolished features into a release deadline.

### The Maintenance Timeline

The Rust project supports the most recent stable version. When a new stable version is released, the old version reaches its end of life. This means each stable version is actively supported for six weeks.

## Unstable Features and Feature Flags

How do developers test new features before they become stable? Rust uses a technique called **feature flags**. 

When a new feature is under active development, it lands in the nightly channel behind a feature flag. If you want to try a work-in-progress feature, you must:
1. Use a nightly release of Rust.
2. Add a special annotation in your source code to opt into that feature flag.

If you use a beta or stable release, you cannot use feature flags. 

This is the key to Rust's model. It lets developers test new features in real-world use before declaring them stable forever. Developers who want the absolute newest edge can use nightly. Developers who want a rock-solid experience can stick with stable and know their code will never break.

This book only covers stable features. In-progress features change often, so they would likely be different by the time you read this. You can find separate online documentation for nightly-only features if you want to explore them.

## Rustup and the Role of Rust Nightly

[rustup](https://github.com/rust-lang/rustup) is a tool that makes it easy to switch between different release channels of Rust. You can switch globally or for a specific project.

By default, you have stable Rust installed. To install nightly Rust, run this command in your terminal:

```rust
$ rustup toolchain install nightly
```

### Listing Your Toolchains

You can view all the toolchains (Rust releases and components) installed on your computer by running:

```powershell
> rustup toolchain list
stable-x86_64-pc-windows-msvc (default)
beta-x86_64-pc-windows-msvc
nightly-x86_64-pc-windows-msvc
```

In this example, the stable toolchain is the default. 

### Setting a Project Override

Most of the time, you will use stable Rust. But you might want to use nightly for one specific project because you need a cutting-edge feature. 

You can use `rustup override` inside that project’s folder to set the nightly toolchain for that directory only:

```rust
$ cd ~/projects/needs-nightly
$ rustup override set nightly
```

Now, whenever you run `rustc` or `cargo` inside `~/projects/needs-nightly`, `rustup` automatically uses nightly Rust instead of your default stable Rust.

## The RFC Process and Teams

How do new features get started? Rust uses a **Request For Comments (RFC)** process. 

If you want an improvement in Rust, you can write up a detailed proposal called an RFC. Anyone can write an RFC. 

The Rust team reviews and discusses these proposals. The team is split into smaller topic subteams for different areas: language design, compiler implementation, infrastructure, documentation, and more. 

### What Happens to an Accepted RFC?

1. The team reviews the proposal and discusses it until they reach a consensus.
2. If the team accepts the proposal, someone implements the code.
3. The new implementation lands on the main branch behind a feature gate (hidden behind a feature flag on nightly builds).
4. Nightly users test the feature and provide feedback.
5. Team members discuss how the feature worked out in practice.
6. If everything looks good, the team removes the feature gate, making the feature **stable**. It then rides the train into a new stable release of Rust!
