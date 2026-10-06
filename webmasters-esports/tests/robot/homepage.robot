*** Settings ***
Library    SeleniumLibrary

*** Variables ***
${URL}    http://localhost:3000

*** Test Cases ***
Homepage Should Load
    Open Browser    ${URL}    chrome
    Maximize Browser Window
    Title Should Contain    Webmasters Esports
    Close Browser