# Implementing an Object-Oriented Design Pattern

> **In this page:**
> - Learn how to implement the state design pattern in Rust using structs and traits.
> - Build a blog post workflow with draft, review, and published states.
> - Compare the object-oriented approach with encoding states directly into Rust's type system.

The _state pattern_ is an object-oriented design pattern. In this pattern, an object has an internal state that is represented by a set of _state objects_. The main object's behavior changes depending on which state it is currently in. 

In this chapter, we will build a blog post workflow. A blog post will hold a state object that is always in one of three states: "draft", "review", or "published".

## How the State Pattern Works

In object-oriented languages, state patterns rely on objects and inheritance. In Rust, we use structs and traits instead. 

- Each state object manages its own behavior.
- Each state object decides when it should change into another state.
- The main `Post` struct knows very little about the details of each state or when transitions happen.

**The main benefit:** When your business requirements change, you do not need to rewrite the main `Post` code. You only update the code inside the specific state object or add a new state object.

### The Blog Post Workflow We Want to Build

Our final program will work like this:

1. A new blog post starts as an empty draft.
2. When the draft is done, you request a review.
3. Once approved, the post becomes published.
4. Only published posts return their text content. Unapproved posts cannot display content.

If a user tries to do something invalid—like approving a draft before requesting a review—nothing happens, and it stays a draft.

---

## Attempting Traditional Object-Oriented Style

There are many ways to write code to solve a problem. First, we will write our code in a traditional object-oriented style. This is possible in Rust, but it does not take full advantage of all of Rust's unique features. Later, we will look at a more idiomatic Rust approach.

**Listing 18-11 (src/main.rs):** *Code that demonstrates the desired behavior we want our `blog` crate to have*

```rust
use blog::Post;

fn main() {
    let mut post = Post::new();

    post.add_text("I ate a salad for lunch today");
    assert_eq!("", post.content());

    post.request_review();
    assert_eq!("", post.content());

    post.approve();
    assert_eq!("I ate a salad for lunch today", post.content());
}
```
*Note: This example does not compile yet because we have not implemented the `blog` crate.*

We want users to create a draft post with `Post::new()`. They can add text, but calling `.content()` on a draft or pending post must return an empty string. Only after calling `.approve()` will the post return its text.

---

### Defining `Post` and Creating a New Instance

Let's start building the library crate. We need a public `Post` struct to hold content and state. We also need a private `State` trait to define the shared behavior of all states.

Inside `Post`, we store the state using a trait object (`Box<dyn State>`) wrapped in an `Option<T>`. 

**Listing 18-12 (src/lib.rs):** *Definition of a `Post` struct and a `new` function that creates a new `Post` instance, a `State` trait, and a `Draft` struct*

```rust
pub struct Post {
    state: Option<Box<dyn State>>,
    content: String,
}

impl Post {
    pub fn new() -> Post {
        Post {
            state: Some(Box::new(Draft {})),
            content: String::new(),
        }
    }
}

trait State {}

struct Draft {}

impl State for Draft {}
```

The `State` trait defines shared behavior for all states (`Draft`, `PendingReview`, and `Published`). Right now, `Draft` is the only state we have created, and it starts automatically when you call `Post::new()`. Because the `state` field is private, users cannot create a post in any other state.

---

### Storing the Text of the Post Content

Next, we add the `add_text` method so users can add text to the blog post.

**Listing 18-13 (src/lib.rs):** *Implementing the `add_text` method to add text to a post’s `content`*

```rust
impl Post {
    // --snip--
    pub fn add_text(&mut self, text: &str) {
        self.content.push_str(text);
    }
}
```

The `add_text` method takes a mutable reference (`&mut self`) because it modifies the post. It appends the text to the `content` string. This behavior does not depend on the post's state.

---

### Ensuring That the Content of a Draft Post Is Empty

Even after adding text, calling `content()` on a draft post must return an empty string. For now, we implement a simple placeholder for `content()`.

**Listing 18-14 (src/lib.rs):** *Adding a placeholder implementation for the `content` method on `Post` that always returns an empty string slice*

```rust
impl Post {
    // --snip--
    pub fn content(&self) -> &str {
        ""
    }
}
```

---

### Requesting a Review, Which Changes the Post’s State

Next, we add `request_review` to change a post's state from `Draft` to `PendingReview`.

**Listing 18-15 (src/lib.rs):** *Implementing `request_review` methods on `Post` and the `State` trait*

```rust
impl Post {
    // --snip--
    pub fn request_review(&mut self) {
        if let Some(s) = self.state.take() {
            self.state = Some(s.request_review())
        }
    }
}

trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
}

struct Draft {}

impl State for Draft {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        Box::new(PendingReview {})
    }
}

struct PendingReview {}

impl State for PendingReview {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        self
    }
}
```

In `State`, the method signature `self: Box<Self>` takes ownership of the box, consuming the old state and returning a new state. We use `self.state.take()` temporarily to move the old state out of `Post` without leaving the field empty.

---

### Adding `approve` to Change `content`'s Behavior

Now we add the `approve` method to move a post from `PendingReview` to `Published`.

**Listing 18-16 (src/lib.rs):** *Implementing the `approve` method on `Post` and the `State` trait*

```rust
impl Post {
    // --snip--
    pub fn approve(&mut self) {
        if let Some(s) = self.state.take() {
            self.state = Some(s.approve())
        }
    }
}

trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn approve(self: Box<Self>) -> Box<dyn State>;
}

struct Draft {}

impl State for Draft {
    // --snip--
    fn approve(self: Box<Self>) -> Box<dyn State> {
        self
    }
}

struct PendingReview {}

impl State for PendingReview {
    // --snip--
    fn approve(self: Box<Self>) -> Box<dyn State> {
        Box::new(Published {})
    }
}

struct Published {}

impl State for Published {
    fn request_review(self: Box<Self>) -> Box<dyn State> {
        self
    }

    fn approve(self: Box<Self>) -> Box<dyn State> {
        self
    }
}
```

Next, we update `Post::content()` so that it delegates to the current state object.

**Listing 18-17 (src/lib.rs):** *Updating the `content` method on `Post` to delegate to a `content` method on `State`*

```rust
impl Post {
    // --snip--
    pub fn content(&self) -> &str {
        self.state.as_ref().unwrap().content(self)
    }
    // --snip--
}
```
*Note: This example does not compile yet because `content` is not yet defined on the `State` trait.*

We use `as_ref()` to get a reference to the option's contents, and `unwrap()` because we know `state` is never `None`. Now, we add `content` to the `State` trait.

**Listing 18-18 (src/lib.rs):** *Adding the `content` method to the `State` trait*

```rust
trait State {
    // --snip--
    fn content<'a>(&self, post: &'a Post) -> &'a str {
        ""
    }
}

// --snip--
struct Published {}

impl State for Published {
    // --snip--
    fn content<'a>(&self, post: &'a Post) -> &'a str {
        &post.content
    }
}
```

The `Draft` and `PendingReview` states use the default implementation (returning `""`), while `Published` overrides it to return `&post.content`.

---

### Evaluating the State Pattern

Using the object-oriented state pattern makes our code easy to extend. To add new features (like a `reject` method or requiring two approvals), we only need to update the relevant state structs.

**Downsides of this approach:**
- Some states become coupled to each other.
- There is some code duplication across methods.
- It doesn't take full advantage of Rust's powerful type system.

---

## Encoding States and Behavior as Types

Instead of hiding states inside a trait object, we can encode states directly into **different Rust types**. This way, Rust's type checker will make invalid transitions a **compile-time error**.

For example, a `DraftPost` will not even have a `content()` method. If you try to call `.content()` on a draft, your code will fail to compile!

**Listing 18-19 (src/lib.rs):** *A `Post` with a `content` method and a `DraftPost` without a `content` method*

```rust
pub struct Post {
    content: String,
}

pub struct DraftPost {
    content: String,
}

impl Post {
    pub fn new() -> DraftPost {
        DraftPost {
            content: String::new(),
        }
    }

    pub fn content(&self) -> &str {
        &self.content
    }
}

impl DraftPost {
    pub fn add_text(&mut self, text: &str) {
        self.content.push_str(text);
    }
}
```

Now, `Post::new()` returns a `DraftPost`. `DraftPost` has an `add_text` method, but no `content` method.

### Implementing Transitions as Type Transformations

Next, we add `PendingReviewPost` and implement state transitions by consuming `self` and returning the new post type.

**Listing 18-20 (src/lib.rs):** *A `PendingReviewPost` that gets created by calling `request_review` on `DraftPost` and an `approve` method that turns a `PendingReviewPost` into a published `Post`*

```rust
impl DraftPost {
    // --snip--
    pub fn request_review(self) -> PendingReviewPost {
        PendingReviewPost {
            content: self.content,
        }
    }
}

pub struct PendingReviewPost {
    content: String,
}

impl PendingReviewPost {
    pub fn approve(self) -> Post {
        Post {
            content: self.content,
        }
    }
}
```

Because `request_review` and `approve` consume `self`, you cannot reuse the old post instance. The workflow is now strictly enforced by the type system!

Here is how `main` looks with this type-safe approach:

**Listing 18-21 (src/main.rs):** *Modifications to `main` to use the new implementation of the blog post workflow*

```rust
use blog::Post;

fn main() {
    let mut post = Post::new();

    post.add_text("I ate a salad for lunch today");

    let post = post.request_review();

    let post = post.approve();

    assert_eq!("I ate a salad for lunch today", post.content());
}
```
*Note: This example does not compile yet until the `blog` crate is fully implemented.*

---

## Summary

You can use trait objects in Rust to implement traditional object-oriented design patterns, giving you runtime flexibility. However, Rust also allows you to encode states directly into the type system to catch bugs at compile time. Both approaches have different trade-offs depending on your project's goals.
