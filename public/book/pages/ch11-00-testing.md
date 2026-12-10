# Writing Automated Tests

> **In this page:**
> - Why we need automated tests to ensure program correctness.
> - How tests check what your code actually does versus what Rust's type system checks.
> - An overview of what you will learn in this chapter about Rust's testing tools.

In his 1972 essay “The Humble Programmer,” Edsger W. Dijkstra said: 

> “Program testing can be a very effective way to show the presence of bugs, but it is hopelessly inadequate for showing their absence.”

This means testing helps us find bugs, but it cannot prove 100% that a program is completely bug-free. However, that does not mean we should skip testing! We should still test as much as we can.

## What is Correctness?

**Correctness** means your code does what you want it to do. 

Rust cares a lot about correctness. Its type system catches many common mistakes. But the type system cannot catch everything. Because of this, Rust includes built-in support for writing automated software tests.

## Why Rust Needs Tests

Imagine you write a function named `add_two`. This function takes a number (an integer) and returns that number plus 2.

When you compile this function, Rust checks its types and borrows. It makes sure you do not pass a `String` or an invalid reference. 

However, Rust **cannot** check if your logic is correct. Rust does not know if you intended to add `2`, add `10`, or subtract `50`. 

This is where tests help.

## Writing and Running Tests

You can write tests to check your code automatically. For example, you can write a test that checks if passing `3` to `add_two` returns `5`. 

Whenever you change your code, you can run these tests. They make sure your code still works the way you expect.

## What You Will Learn in This Chapter

Testing is a large topic. While we cannot cover every single detail in one chapter, we will learn:

- The tools and features Rust provides for testing.
- The annotations and macros you can use to write tests.
- How to run tests and use different options.
- How to organize your tests into unit tests and integration tests.
