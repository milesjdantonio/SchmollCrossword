package com.crossword;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Constructor;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AnnotationTypeFilter;
import org.springframework.stereotype.Component;

// Spring needs to know which constructor to use when a bean has several and none takes no arguments: a bean
// without an @Autowired one stops the server at start-up (the tests build these classes by hand and never notice).
class BeanConstructorsTest {

    @Test
    void everyBeanWithSeveralConstructorsSaysWhichOneSpringUses() throws Exception {
        ClassPathScanningCandidateComponentProvider scan = new ClassPathScanningCandidateComponentProvider(false);
        scan.addIncludeFilter(new AnnotationTypeFilter(Component.class));
        List<String> bad = new ArrayList<>();
        for (var def : scan.findCandidateComponents("com.crossword")) {
            Class<?> type = Class.forName(def.getBeanClassName());
            Constructor<?>[] all = type.getDeclaredConstructors();
            if (all.length < 2) continue;
            boolean noArgs = false, marked = false;
            for (Constructor<?> c : all) {
                if (c.getParameterCount() == 0) noArgs = true;
                if (c.isAnnotationPresent(Autowired.class)) marked = true;
            }
            if (!noArgs && !marked) bad.add(type.getSimpleName());
        }
        assertTrue(bad.isEmpty(), "no @Autowired constructor on: " + bad);
    }
}
