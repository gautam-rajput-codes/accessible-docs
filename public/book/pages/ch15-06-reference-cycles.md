# Reference Cycles Can Leak Memory

> **In this page:**
> - How `Rc<T>` and `RefCell<T>` can accidentally create memory leaks through reference cycles.
> - Why Rust allows memory leaks and how to spot them.
> - How to use `Weak<T>` smart pointers to prevent reference cycles in tree structures.

Rust guarantees memory safety. However, it is still possible to accidentally create memory that is never cleaned up. This is called a **memory leak**. 

Preventing memory leaks completely is not one of Rust's rules. This means memory leaks are still considered memory safe in Rust. 

You can create a memory leak using `Rc<T>` and `RefCell<T>`. If you create items that refer to each other in a circle (a cycle), their reference counts will never drop to 0. As a result, Rust will never drop their values.

## Creating a Reference Cycle

Let us see how a reference cycle happens and how to prevent it. We will start with a custom `List` enum and a `tail` method, as shown in Listing 15-25.

**Listing 15-25 (src/main.rs):** *A cons list definition that holds a `RefCell<T>` so that we can modify what a `Cons` variant is referring to*

```rust
use crate::List::{Cons, Nil};
use std::cell::RefCell;
use std::rc::Rc;

#[derive(Debug)]
enum List {
    Cons(i32, RefCell<Rc<List>>),
    Nil,
}

impl List {
    fn tail(&self) -> Option<&RefCell<Rc<List>>> {
        match self {
            Cons(_, item) => Some(item),
            Nil => None,
        }
    }
}
```

This `List` definition is similar to the one we used earlier. 

The second element in the `Cons` variant is now a `RefCell<Rc<List>>`. This lets us change the `List` value that a `Cons` variant points to. 

We also added a `tail` method. This method makes it easy to access the second item of a `Cons` variant.

Next, in Listing 15-26, we add a `main` function. This code creates a list in variable `a` and another list in variable `b` that points to `a`. Then, it changes `a` so that it points to `b`, creating a reference cycle. 

We also include `println!` statements to track the reference counts.

**Listing 15-26 (src/main.rs):** *Creating a reference cycle of two `List` values pointing to each other*

*Note: The final `println!` line is commented out because running it causes a stack overflow.*

```rust
fn main() {
    let a = Rc::new(Cons(5, RefCell::new(Rc::new(Nil))));

    println!("a initial rc count = {}", Rc::strong_count(&a));
    println!("a next item = {:?}", a.tail());

    let b = Rc::new(Cons(10, RefCell::new(Rc::clone(&a))));

    println!("a rc count after b creation = {}", Rc::strong_count(&a));
    println!("b initial rc count = {}", Rc::strong_count(&b));
    println!("b next item = {:?}", b.tail());

    if let Some(link) = a.tail() {
        *link.borrow_mut() = Rc::clone(&b);
    }

    println!("b rc count after changing a = {}", Rc::strong_count(&b));
    println!("a rc count after changing a = {}", Rc::strong_count(&a));

    // Uncomment the next line to see that we have a cycle;
    // it will overflow the stack.
    // println!("a next item = {:?}", a.tail());
}
```

First, we create an `Rc<List>` in `a` holding `5, Nil`. 

Then, we create an `Rc<List>` in `b` holding `10` and pointing to `a`.

Next, we modify `a` to point to `b` instead of `Nil`. 
- We use the `tail` method to get a reference to the `RefCell<Rc<List>>` inside `a`, and store it in `link`.
- We use `borrow_mut` on that `RefCell` to change its inner value from `Nil` to the `Rc<List>` in `b`.

When we run this code (with the last `println!` commented out), we get this output:

```console
$ cargo run
   Compiling cons-list v0.1.0 (file:///projects/cons-list)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.53s
     Running `target/debug/cons-list`
a initial rc count = 1
a next item = Some(RefCell { value: Nil })
a rc count after b creation = 2
b initial rc count = 1
b next item = Some(RefCell { value: Cons(5, RefCell { value: Nil }) })
b rc count after changing a = 2
a rc count after changing a = 2
```

After changing `a` to point to `b`, the reference count for both `a` and `b` is `2`. 

At the end of `main`, Rust drops variable `b`. This decreases `b`'s reference count from 2 to 1. 

However, `b`'s memory on the heap is not dropped because its reference count is still 1 (not 0). 

Next, Rust drops variable `a`. This decreases `a`'s reference count from 2 to 1. 

`a`'s memory cannot be dropped either because `b` still points to it. The memory stays allocated forever.

Figure 15-4 illustrates this reference cycle:

![A rectangle labeled 'a' that points to a rectangle containing the integer 5. A rectangle labeled 'b' that points to a rectangle containing the integer 10. The rectangle containing 5 points to the rectangle containing 10, and the rectangle containing 10 points back to the rectangle containing 5, creating a cycle.](img/trpl15-04.svg)

*Figure 15-4: A reference cycle of lists `a` and `b` pointing to each other*

If you uncomment the final `println!` line and run the program, Rust tries to print the cycle (`a` points to `b`, which points to `a`, and so on). This repeats until the program runs out of stack space and overflows the stack.

In this simple example, the program ends right after creating the cycle, so the leak does not cause major issues. 

However, in a large program that allocates lots of memory in cycles and keeps running, the memory leak will waste system resources and can eventually cause the system to run out of memory.

Creating reference cycles is not common, but it can happen. 

If you use `RefCell<T>` combined with `Rc<T>` (or similar nested types with interior mutability and reference counting), you must ensure you do not create cycles. Rust will not catch them for you. 

A reference cycle is a logic bug. You should use automated tests, code reviews, and careful design to prevent them.

Another way to avoid reference cycles is to redesign your data structures. You can arrange them so that some references express ownership while others do not. 

Only ownership relationships affect whether a value can be dropped. 

In our cons list example, `Cons` variants always need to own their list, so redesigning the data structure is not possible there. 

Next, let us look at graph examples with parent and child nodes to see how non-ownership relationships prevent reference cycles.

---

## Preventing Reference Cycles Using `Weak<T>`

So far, we have learned that calling `Rc::clone` increases the `strong_count` of an `Rc<T>` instance. An `Rc<T>` instance is cleaned up only when its `strong_count` is 0.

You can also create a **weak reference** to the value inside an `Rc<T>` instance by calling `Rc::downgrade` and passing a reference to the `Rc<T>`. 

- **Strong references** share ownership of an `Rc<T>` instance.
- **Weak references** do not express ownership. Their count does not affect when an `Rc<T>` instance is cleaned up.

Weak references will not cause reference cycles. Any cycle that involves only weak references will break automatically once the strong reference count of the involved values reaches 0.

When you call `Rc::downgrade`, you get a smart pointer of type `Weak<T>`. 

Instead of increasing the `strong_count`, calling `Rc::downgrade` increases the `weak_count` by 1. 

The `Rc<T>` type uses `weak_count` to track how many `Weak<T>` references exist. 

The key difference is that `weak_count` does not need to be 0 for the `Rc<T>` instance to be cleaned up and dropped.

### Checking If a Weak Reference Value Exists

Because the value pointed to by a `Weak<T>` might have already been dropped, you cannot use the weak reference directly. 

You must first verify that the value still exists. 

To do this, call the `upgrade` method on a `Weak<T>` instance. It returns an `Option<Rc<T>>`:
- It returns `Some` if the `Rc<T>` value still exists.
- It returns `None` if the `Rc<T>` value has been dropped.

Because `upgrade` returns an `Option`, Rust forces you to handle both `Some` and `None` cases, keeping your code safe from invalid pointers.

---

### Creating a Tree Data Structure

To see how `Weak<T>` works in practice, let us build a tree data structure. 

Instead of a list where each item only knows about the next item, our tree nodes will know about their **child** items and their **parent** items.

#### 1. Building Nodes with Children

First, let us build a tree where nodes know about their children. We define a `Node` struct that holds an `i32` value and a vector of child nodes:

**Filename: src/main.rs**

```rust
use std::cell::RefCell;
use std::rc::Rc;

#[derive(Debug)]
struct Node {
    value: i32,
    children: RefCell<Vec<Rc<Node>>>,
}
```

We want a parent `Node` to own its children. We also want variables to share ownership so we can access any node directly. 

To achieve this, the vector stores values of type `Rc<Node>`. 

We also wrap the vector in a `RefCell<Vec<Rc<Node>>>` so we can modify which nodes are children.

In Listing 15-27, we create two nodes:
1. `leaf`: a node with the value `3` and no children.
2. `branch`: a node with the value `5` and `leaf` as one of its children.

**Listing 15-27 (src/main.rs):** *Creating a `leaf` node with no children and a `branch` node with `leaf` as one of its children*

```rust
fn main() {
    let leaf = Rc::new(Node {
        value: 3,
        children: RefCell::new(vec![]),
    });

    let branch = Rc::new(Node {
        value: 5,
        children: RefCell::new(vec![Rc::clone(&leaf)]),
    });
}
```

When we clone `leaf` and store it in `branch`, the `leaf` node gets two owners: `leaf` and `branch`. 

You can go from `branch` to `leaf` using `branch.children`. 

However, you cannot go from `leaf` to `branch` because `leaf` has no reference to `branch`. 

We want `leaf` to know that `branch` is its parent. Let us add that next.

---

#### 2. Adding a Reference from a Child to Its Parent

To let a child node know about its parent, we need to add a `parent` field to our `Node` struct.

What should the type of `parent` be? 
- It cannot be an `Rc<T>`, because that would create a reference cycle (`leaf.parent` points to `branch`, and `branch.children` points to `leaf`). Their strong counts would never reach 0.

Let us think about ownership:
- A parent node **should** own its children. If a parent is dropped, its children should be dropped too.
- A child **should not** own its parent. If a child is dropped, the parent should remain alive.

This is the exact situation where we use **weak references**.

So, instead of `Rc<T>`, we make the `parent` field use `Weak<T>`—specifically, a `RefCell<Weak<Node>>`. 

Our updated `Node` struct looks like this:

**Filename: src/main.rs**

```rust
use std::cell::RefCell;
use std::rc::{Rc, Weak};

#[derive(Debug)]
struct Node {
    value: i32,
    parent: RefCell<Weak<Node>>,
    children: RefCell<Vec<Rc<Node>>>,
}
```

Now a node can refer to its parent without owning it. 

In Listing 15-28, we update `main` so that the `leaf` node can refer to its parent, `branch`.

**Listing 15-28 (src/main.rs):** *A `leaf` node with a weak reference to its parent node, `branch`*

```rust
fn main() {
    let leaf = Rc::new(Node {
        value: 3,
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(vec![]),
    });

    println!("leaf parent = {:?}", leaf.parent.borrow().upgrade());

    let branch = Rc::new(Node {
        value: 5,
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(vec![Rc::clone(&leaf)]),
    });

    *leaf.parent.borrow_mut() = Rc::downgrade(&branch);

    println!("leaf parent = {:?}", leaf.parent.borrow().upgrade());
}
```

When we create `leaf`, it starts without a parent. We initialize its `parent` field with a new, empty `Weak<Node>` reference using `Weak::new()`.

If we try to check `leaf`'s parent using `upgrade` at this point, we get `None`. The first `println!` outputs:

```text
leaf parent = None
```

Next, we create the `branch` node. It also starts with an empty `Weak<Node>` parent reference. 

After creating `branch` and adding `leaf` as its child, we update `leaf`'s parent reference:
- We call `borrow_mut` on `leaf.parent` to get mutable access.
- We use `Rc::downgrade(&branch)` to create a `Weak<Node>` pointing to `branch`.

When we print `leaf`'s parent again, we get a `Some` variant containing `branch`. `leaf` can now access its parent successfully.

When we print `leaf`, it does not cause an infinite stack overflow like our previous cycle example. Instead, `Weak<Node>` references display as `(Weak)`:

```text
leaf parent = Some(Node { value: 5, parent: RefCell { value: (Weak) },
children: RefCell { value: [Node { value: 3, parent: RefCell { value: (Weak) },
children: RefCell { value: [] } }] } })
```

The lack of infinite output proves that our code did not create a reference cycle.

---

### Visualizing Changes to `strong_count` and `weak_count`

Let us examine how `strong_count` and `weak_count` change over time. 

In Listing 15-29, we create an inner scope for `branch`. This lets us see what happens when `branch` is created and then dropped when it goes out of scope.

**Listing 15-29 (src/main.rs):** *Creating `branch` in an inner scope and examining strong and weak reference counts*

```rust
fn main() {
    let leaf = Rc::new(Node {
        value: 3,
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(vec![]),
    });

    println!(
        "leaf strong = {}, weak = {}",
        Rc::strong_count(&leaf),
        Rc::weak_count(&leaf),
    );

    {
        let branch = Rc::new(Node {
            value: 5,
            parent: RefCell::new(Weak::new()),
            children: RefCell::new(vec![Rc::clone(&leaf)]),
        });

        *leaf.parent.borrow_mut() = Rc::downgrade(&branch);

        println!(
            "branch strong = {}, weak = {}",
            Rc::strong_count(&branch),
            Rc::weak_count(&branch),
        );

        println!(
            "leaf strong = {}, weak = {}",
            Rc::strong_count(&leaf),
            Rc::weak_count(&leaf),
        );
    }

    println!("leaf parent = {:?}", leaf.parent.borrow().upgrade());
    println!(
        "leaf strong = {}, weak = {}",
        Rc::strong_count(&leaf),
        Rc::weak_count(&leaf),
    );
}
```

Let us trace the counts step by step:

1. **After creating `leaf`:**
   - `leaf`'s `Rc<Node>` has a **strong count of 1** and a **weak count of 0**.

2. **Inside the inner scope (after creating `branch`):**
   - The `Rc<Node>` in `branch` has a **strong count of 1** and a **weak count of 1** (because `leaf.parent` points to `branch` with a weak reference).
   - The `Rc<Node>` in `leaf` has a **strong count of 2** (owned by `leaf` variable and by `branch.children`) and a **weak count of 0**.

3. **When the inner scope ends:**
   - `branch` goes out of scope. 
   - The strong count of `branch` drops from 1 to 0, so the `branch` node is dropped.
   - Even though `leaf.parent` had a weak count of 1 pointing to `branch`, weak counts do not prevent dropping. Therefore, `branch` is successfully cleaned up without any memory leaks.

4. **After the inner scope ends:**
   - If we check `leaf.parent` using `upgrade`, we get `None` because `branch` no longer exists.
   - At the end of the program, `leaf`'s `Rc<Node>` returns to a strong count of 1 and a weak count of 0.

All the logic for managing strong counts, weak counts, and dropping values is built directly into `Rc<T>` and `Weak<T>`. 

By making the parent-to-child relationship a strong reference and the child-to-parent relationship a `Weak<T>` reference, you can link nodes in both directions safely without creating memory leaks.

---

## Summary

In this chapter, we explored smart pointers and the different trade-offs they offer compared to regular Rust references:

- **`Box<T>`**: Allocates data on the heap and has a known size.
- **`Rc<T>`**: Enables multiple ownership by tracking the number of strong references to data on the heap.
- **`RefCell<T>`**: Provides interior mutability. It lets you mutate data even when the reference is immutable, enforcing borrowing rules at runtime instead of compile time.

We also covered:
- The **`Deref`** and **`Drop`** traits, which power smart pointer behavior.
- Reference cycles and how they cause memory leaks.
- How to prevent memory leaks using **`Weak<T>`** smart pointers.

If you want to learn how to implement your own custom smart pointers, check out [The Rustonomicon][nomicon].

Next, we will explore concurrency in Rust and learn about a few new smart pointers!

[nomicon]: ../nomicon/index.html
