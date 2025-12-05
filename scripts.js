document.addEventListener('DOMContentLoaded', () => {
    fetch('data.json')
        .then(response => response.json())
        .then(data => {
            const agenda = processAgenda(data);
            renderAgenda(agenda);
        });
});

function processAgenda(data) {
    const sessions = data.map(session => {
        const start = new Date(session.start_timestamp + 'Z'); // Append Z to indicate UTC
        const end = new Date(session.end_timestamp + 'Z');

        return {
            ...session,
            start_ist: start,
            end_ist: end,
        };
    });

    sessions.sort((a, b) => a.start_ist - b.start_ist);

    const timeSlots = [];
    const tracks = new Map();

    sessions.forEach(session => {
        const timeSlot = timeSlots.find(slot => slot.start.getTime() === session.start_ist.getTime() && slot.end.getTime() === session.end_ist.getTime());
        if (!timeSlot) {
            timeSlots.push({ start: session.start_ist, end: session.end_ist, sessions: [session] });
        } else {
            timeSlot.sessions.push(session);
        }
    });
    
    timeSlots.sort((a,b) => a.start - b.start);

    let trackCount = 0;
    timeSlots.forEach(slot => {
        if (slot.sessions.length > trackCount) {
            trackCount = slot.sessions.length;
        }
    });

    const agenda = {
        timeSlots,
        trackCount
    };

    return agenda;
}


function renderAgenda(agenda) {
    const container = document.getElementById('agenda-container');
    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const tbody = document.createElement('tbody');

    const headerRow = document.createElement('tr');
    const timeHeader = document.createElement('th');
    timeHeader.textContent = 'Time';
    headerRow.appendChild(timeHeader);

    for (let i = 1; i <= agenda.trackCount; i++) {
        const trackHeader = document.createElement('th');
        trackHeader.textContent = `Track ${i}`;
        headerRow.appendChild(trackHeader);
    }
    thead.appendChild(headerRow);
    table.appendChild(thead);

    agenda.timeSlots.forEach(slot => {
        const row = document.createElement('tr');
        const timeCell = document.createElement('td');
        timeCell.setAttribute('data-label', 'Time');
        const startTime = slot.start.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
        const endTime = slot.end.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
        timeCell.textContent = `${startTime} - ${endTime}`;
        timeCell.classList.add('time-slot');
        row.appendChild(timeCell);

        for (let i = 0; i < agenda.trackCount; i++) {
            const cell = document.createElement('td');
            cell.setAttribute('data-label', `Track ${i + 1}`);
            const session = slot.sessions[i];
            if (session) {
                const sessionCard = document.createElement('div');
                sessionCard.classList.add('session-card');
                sessionCard.style.backgroundColor = '#3c4043';
                sessionCard.addEventListener('click', () => openModal(session));

                const title = document.createElement('div');
                title.classList.add('session-title');
                title.textContent = session.session_title;
                sessionCard.appendChild(title);

                if (session.session_speakers && session.session_speakers.length > 0) {
                    const speakers = document.createElement('div');
                    speakers.classList.add('session-speakers');
                    speakers.textContent = session.session_speakers.map(s => s.name).join(', ');
                    sessionCard.appendChild(speakers);
                }
                cell.appendChild(sessionCard);
            }
            row.appendChild(cell);
        }
        tbody.appendChild(row);
    });
    table.appendChild(tbody);

    container.appendChild(table);

    const modal = document.getElementById('session-modal');
    const closeButton = document.getElementsByClassName('close-button')[0];
    closeButton.onclick = function() {
        modal.style.display = 'none';
    }
    window.onclick = function(event) {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    }
}

function openModal(session) {
    const modal = document.getElementById('session-modal');
    const modalBody = document.getElementById('modal-content-body');

    let speakersHtml = '';
    if (session.session_speakers && session.session_speakers.length > 0) {
        speakersHtml = session.session_speakers.map(speaker => `
            <div>
                <h4>${speaker.name}</h4>
                <p><em>${speaker.designation}, ${speaker.organisation}</em></p>
                <div>${speaker.about}</div>
            </div>
        `).join('<hr>');
    }

    modalBody.innerHTML = `
        <h2>${session.session_title}</h2>
        <p>${session.session_description || ''}</p>
        <hr>
        <h3>Speakers</h3>
        ${speakersHtml || 'No speakers for this session.'}
    `;

    modal.style.display = 'block';
}