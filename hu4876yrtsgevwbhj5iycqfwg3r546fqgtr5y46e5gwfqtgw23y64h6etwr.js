 // App State (same as original)
        let appState = {
            user: null,
            batches: [],
            currentBatch: null,
            currentSubject: null,
            currentTopic: null,
            favorites: JSON.parse(localStorage.getItem('rwa_favorites')) || [],
            contentType: 'videos',
            debugMode: true
        };

        // API Configuration (same as original)
        const API_BASE = 'https://rwawebfree.vercel.app/api/proxy';

        // Initialize 3D Background
        function init3DBackground() {
            const canvas = document.getElementById('bg-canvas');
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
            const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
            
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            
            // Create floating geometry
            const geometry = new THREE.IcosahedronGeometry(1, 0);
            const material = new THREE.MeshBasicMaterial({ 
                color: 0x3b82f6, 
                wireframe: true,
                transparent: true,
                opacity: 0.1
            });
            
            const particles = [];
            const particleCount = 50;
            
            for (let i = 0; i < particleCount; i++) {
                const particle = new THREE.Mesh(geometry, material);
                particle.position.set(
                    (Math.random() - 0.5) * 50,
                    (Math.random() - 0.5) * 50,
                    (Math.random() - 0.5) * 50
                );
                particle.scale.setScalar(Math.random() * 0.5 + 0.1);
                scene.add(particle);
                particles.push({
                    mesh: particle,
                    speed: Math.random() * 0.02 + 0.01
                });
            }
            
            camera.position.z = 20;
            
            // Animation loop
            function animate() {
                requestAnimationFrame(animate);
                
                particles.forEach(p => {
                    p.mesh.rotation.x += p.speed * 0.5;
                    p.mesh.rotation.y += p.speed;
                    p.mesh.position.y += Math.sin(Date.now() * 0.001 + p.mesh.position.x) * 0.01;
                });
                
                renderer.render(scene, camera);
            }
            
            // Handle resize
            window.addEventListener('resize', () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            });
            
            animate();
        }

        // Initialize App with 3D Background
        window.onload = function() {
            init3DBackground();
            
            setTimeout(() => {
                const savedUser = localStorage.getItem('rwa_user');
                if (savedUser) {
                    appState.user = JSON.parse(savedUser);
                    showMainApp();
                } else {
                    showSetupScreen();
                }
            }, 2000);
        };

        // Show Setup Screen
        function showSetupScreen() {
            document.getElementById('splash').style.display = 'none';
            document.getElementById('setup').style.display = 'block';
        }

        // Complete Setup
        function completeSetup() {
            const name = document.getElementById('studentName').value.trim();
            if (!name) {
                showToast('Please enter your name');
                return;
            }

            appState.user = {
                name: name,
                id: 'user_' + Date.now(),
                avatar: Math.floor(Math.random() * 5) + 1
            };

            localStorage.setItem('rwa_user', JSON.stringify(appState.user));
            showMainApp();
            loadBatches();
        }

        // Show Main App
        function showMainApp() {
            document.getElementById('setup').style.display = 'none';
            document.getElementById('splash').style.display = 'none';
            document.getElementById('app').style.display = 'block';
            
            updateProfileDisplay();
            loadBatches();
        }

        // Update Profile Display
        function updateProfileDisplay() {
            if (appState.user) {
                const name = appState.user.name;
                document.getElementById('profileName').textContent = name;
                document.getElementById('profilePic').innerHTML = name.charAt(0).toUpperCase();
                document.getElementById('profileAvatar').innerHTML = name.charAt(0).toUpperCase();
                
                // Avatar colors based on name hash
                const colors = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444'];
                const hash = name.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
                const color = colors[hash % colors.length];
                
                document.getElementById('profilePic').style.background = `linear-gradient(145deg, ${color}, ${color}80)`;
                document.getElementById('profileAvatar').style.background = `linear-gradient(145deg, ${color}, ${color}80)`;
            }
        }

        // Load Batches (original function with 3D card rendering)
        async function loadBatches() {
            try {
                showToast('Loading batches...');
                const response = await fetch(`${API_BASE}?endpoint=/get/mycoursev2?`);
                const data = await response.json();
                
                if (appState.debugMode) {
                    console.log('Batches API Response:', data);
                }
                
                if (data.data && data.data.length > 0) {
                    appState.batches = data.data;
                    renderBatches3D(appState.batches);
                    showToast('Batches loaded successfully');
                } else {
                    document.getElementById('batchesList').innerHTML = 
                        '<div class="card-3d card-large" style="text-align: center; padding: 50px 20px;">' +
                        '<i class="fas fa-inbox" style="font-size: 48px; color: #64748b; margin-bottom: 20px;"></i>' +
                        '<h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #94a3b8;">No batches available</h4>' +
                        '<p style="color: #64748b; font-size: 14px;">Check back later for new learning batches</p>' +
                        '</div>';
                    showToast('No batches found');
                }
            } catch (error) {
                console.error('Error loading batches:', error);
                document.getElementById('batchesList').innerHTML = 
                    '<div class="card-3d card-large" style="text-align: center; padding: 50px 20px; border-color: #ef4444;">' +
                    '<i class="fas fa-wifi-slash" style="font-size: 48px; color: #ef4444; margin-bottom: 20px;"></i>' +
                    '<h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #ef4444;">Connection Error</h4>' +
                    '<p style="color: #64748b; font-size: 14px;">Failed to load batches. Please check your connection.</p>' +
                    '</div>';
                showToast('Connection error');
            }
        }

        // Render Batches with 3D Cards
        function renderBatches3D(batches) {
            const container = document.getElementById('batchesList');
            if (!container) return;

            container.innerHTML = batches.map(batch => `
                <div class="card-3d glow" onclick="openBatch('${batch.id}', '${batch.course_name.replace(/'/g, "\\'")}')">
                    <div style="display: flex; align-items: center; gap: 20px;">
                        <div style="width: 80px; height: 80px; border-radius: 16px; overflow: hidden; flex-shrink: 0; position: relative;">
                            <img src="${batch.course_thumbnail}" 
                                 style="width: 100%; height: 100%; object-fit: cover;"
                                 onerror="this.onerror=null; this.src='https://via.placeholder.com/80/1e293b/94a3b8?text=BATCH'">
                            <div style="position: absolute; inset: 0; background: linear-gradient(45deg, transparent, rgba(59, 130, 246, 0.1));"></div>
                        </div>
                        <div style="flex: 1;">
                            <h4 style="font-weight: 800; margin-bottom: 8px; font-size: 18px; color: white;">${batch.course_name}</h4>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                                <span style="background: rgba(59, 130, 246, 0.1); color: #3b82f6; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; border: 1px solid rgba(59, 130, 246, 0.3);">
                                    <i class="fas fa-play-circle" style="margin-right: 4px;"></i>
                                    LIVE
                                </span>
                                <span style="color: #94a3b8; font-size: 12px;">
                                    <i class="fas fa-book" style="margin-right: 4px;"></i>
                                    Interactive
                                </span>
                            </div>
                            <p style="color: #64748b; font-size: 12px;">Tap to explore subjects and topics</p>
                        </div>
                        <i class="fas fa-chevron-right" style="color: #3b82f6; font-size: 18px;"></i>
                    </div>
                </div>
            `).join('');
        }

        // Open Batch (original function with 3D updates)
        async function openBatch(batchId, batchName) {
            appState.currentBatch = { id: batchId, name: batchName };
            
            document.getElementById('batchName').textContent = batchName;
            document.getElementById('pageTitle').textContent = 'Subjects';
            document.getElementById('pageSubtitle').textContent = batchName;
            
            switchTab('subjects');
            
            try {
                showToast('Loading subjects...');
                
                const endpoint = `/get/allsubjectfrmlivecourseclass?courseid=${batchId}&start=-1`;
                const encodedEndpoint = encodeURIComponent(endpoint);
                const url = `${API_BASE}?endpoint=${encodedEndpoint}`;
                
                if (appState.debugMode) {
                    console.log('Subjects API URL:', url);
                }
                
                const response = await fetch(url);
                const data = await response.json();
                
                if (appState.debugMode) {
                    console.log('Subjects API Response:', data);
                }
                
                if (data.data && data.data.length > 0) {
                    renderSubjects3D(data.data);
                    showToast('Subjects loaded');
                } else if (data.subjects && data.subjects.length > 0) {
                    renderSubjects3D(data.subjects);
                    showToast('Subjects loaded');
                } else {
                    document.getElementById('subjectsList').innerHTML = 
                        '<div class="card-3d card-large" style="text-align: center; padding: 50px 20px;">' +
                        '<i class="fas fa-book" style="font-size: 48px; color: #64748b; margin-bottom: 20px;"></i>' +
                        '<h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #94a3b8;">No subjects found</h4>' +
                        '<p style="color: #64748b; font-size: 14px;">This batch doesn\'t contain any subjects yet.</p>' +
                        '</div>';
                    showToast('No subjects found');
                }
            } catch (error) {
                console.error('Error loading subjects:', error);
                document.getElementById('subjectsList').innerHTML = 
                    '<div class="card-3d card-large" style="text-align: center; padding: 50px 20px; border-color: #ef4444;">' +
                    '<i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #ef4444; margin-bottom: 20px;"></i>' +
                    '<h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #ef4444;">API Error</h4>' +
                    '<p style="color: #64748b; font-size: 14px;">Failed to load subjects. Please try again.</p>' +
                    '</div>';
                showToast('Failed to load subjects');
            }
        }

        // Render Subjects with 3D Cards
        function renderSubjects3D(subjects) {
            const container = document.getElementById('subjectsList');
            if (!container) return;

            const subjectsArray = Array.isArray(subjects) ? subjects : 
                                 subjects.data ? subjects.data : 
                                 subjects.subjects ? subjects.subjects : [];
            
            if (subjectsArray.length === 0) {
                container.innerHTML = 
                    '<div class="card-3d card-large" style="text-align: center; padding: 50px 20px;">' +
                    '<i class="fas fa-book" style="font-size: 48px; color: #64748b; margin-bottom: 20px;"></i>' +
                    '<h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #94a3b8;">No subjects found</h4>' +
                    '<p style="color: #64748b; font-size: 14px;">No subjects available in this batch.</p>' +
                    '</div>';
                return;
            }

            container.innerHTML = subjectsArray.map(subject => {
                const subjectId = subject.subjectid || subject.id || subject.subject_id;
                const subjectName = subject.subject_name || subject.name || 'Unnamed Subject';
                const color = getSubjectColor(subjectName);
                
                return `
                    <div class="card-3d" onclick="openTopics('${subjectId}', '${subjectName.replace(/'/g, "\\'")}')">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div style="display: flex; align-items: center; gap: 20px;">
                                <div style="width: 60px; height: 60px; border-radius: 15px; background: ${color}; display: flex; align-items: center; justify-content: center;">
                                    <i class="fas fa-book-open" style="color: white; font-size: 24px;"></i>
                                </div>
                                <div>
                                    <h4 style="font-weight: 800; margin-bottom: 8px; font-size: 18px; color: white;">${subjectName}</h4>
                                    <div style="display: flex; align-items: center; gap: 10px;">
                                        <span style="color: #94a3b8; font-size: 12px;">
                                            <i class="fas fa-layer-group" style="margin-right: 4px;"></i>
                                            Contains topics
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <i class="fas fa-chevron-right" style="color: #3b82f6; font-size: 18px;"></i>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // Get Color for Subject
        function getSubjectColor(subjectName) {
            const colors = [
                'linear-gradient(145deg, #3b82f6, #2563eb)',
                'linear-gradient(145deg, #10b981, #059669)',
                'linear-gradient(145deg, #8b5cf6, #7c3aed)',
                'linear-gradient(145deg, #f59e0b, #d97706)',
                'linear-gradient(145deg, #ef4444, #dc2626)'
            ];
            const hash = subjectName.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
            return colors[hash % colors.length];
        }

        // Open Topics (original function with 3D updates)
        async function openTopics(subjectId, subjectName) {
            appState.currentSubject = { id: subjectId, name: subjectName };
            
            document.getElementById('subjectName').textContent = subjectName;
            document.getElementById('pageTitle').textContent = 'Topics';
            document.getElementById('pageSubtitle').textContent = subjectName;
            
            switchTab('topics');
            
            try {
                showToast('Loading topics...');
                
                const endpoint = `/get/alltopicfrmlivecourseclass?courseid=${appState.currentBatch.id}&subjectid=${subjectId}&start=-1`;
                const encodedEndpoint = encodeURIComponent(endpoint);
                const url = `${API_BASE}?endpoint=${encodedEndpoint}`;
                
                if (appState.debugMode) {
                    console.log('Topics API URL:', url);
                }
                
                const response = await fetch(url);
                const data = await response.json();
                
                if (appState.debugMode) {
                    console.log('Topics API Response:', data);
                }
                
                if (data.data && data.data.length > 0) {
                    renderTopics3D(data.data);
                    showToast('Topics loaded');
                } else if (data.topics && data.topics.length > 0) {
                    renderTopics3D(data.topics);
                    showToast('Topics loaded');
                } else {
                    document.getElementById('topicsList').innerHTML = 
                        '<div class="card-3d card-large" style="text-align: center; padding: 50px 20px;">' +
                        '<i class="fas fa-tasks" style="font-size: 48px; color: #64748b; margin-bottom: 20px;"></i>' +
                        '<h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #94a3b8;">No topics found</h4>' +
                        '<p style="color: #64748b; font-size: 14px;">This subject doesn\'t contain any topics yet.</p>' +
                        '<button onclick="loadSampleTopics()" class="btn-3d" style="margin-top: 20px; width: auto; padding: 12px 24px;">Load Sample Topics</button>' +
                        '</div>';
                    showToast('No topics found');
                }
            } catch (error) {
                console.error('Error loading topics:', error);
                document.getElementById('topicsList').innerHTML = 
                    '<div class="card-3d card-large" style="text-align: center; padding: 50px 20px; border-color: #ef4444;">' +
                    '<i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #ef4444; margin-bottom: 20px;"></i>' +
                    '<h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #ef4444;">API Error</h4>' +
                    '<p style="color: #64748b; font-size: 14px;">Failed to load topics. Please try again.</p>' +
                    '<button onclick="loadSampleTopics()" class="btn-3d" style="margin-top: 20px; width: auto; padding: 12px 24px;">Load Sample Topics</button>' +
                    '</div>';
                showToast('Failed to load topics');
            }
        }

        // Load Sample Topics (unchanged)
        function loadSampleTopics() {
            const sampleTopics = [
                { topicid: '1', topic_name: 'Introduction to Topic' },
                { topicid: '2', topic_name: 'Basic Concepts' },
                { topicid: '3', topic_name: 'Advanced Concepts' },
                { topicid: '4', topic_name: 'Practice Questions' },
                { topicid: '5', topic_name: 'Revision Notes' }
            ];
            
            renderTopics3D(sampleTopics);
            showToast('Loaded sample topics');
        }

        // Render Topics with 3D Cards
        function renderTopics3D(topics) {
            const container = document.getElementById('topicsList');
            if (!container) return;

            const topicsArray = Array.isArray(topics) ? topics : 
                               topics.data ? topics.data : 
                               topics.topics ? topics.topics : [];
            
            if (topicsArray.length === 0) {
                container.innerHTML = 
                    '<div class="card-3d card-large" style="text-align: center; padding: 50px 20px;">' +
                    '<i class="fas fa-tasks" style="font-size: 48px; color: #64748b; margin-bottom: 20px;"></i>' +
                    '<h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #94a3b8;">No topics available</h4>' +
                    '<p style="color: #64748b; font-size: 14px;">No topics found for this subject.</p>' +
                    '</div>';
                return;
            }

            container.innerHTML = topicsArray.map((topic, index) => {
                const topicId = topic.topicid || topic.id || topic.topic_id;
                const topicName = topic.topic_name || topic.name || 'Unnamed Topic';
                const colors = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444'];
                const color = colors[index % colors.length];
                
                return `
                    <div class="card-3d" onclick="openContent('${topicId}', '${topicName.replace(/'/g, "\\'")}')">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div style="display: flex; align-items: center; gap: 20px;">
                                <div style="width: 50px; height: 50px; border-radius: 12px; background: ${color}; display: flex; align-items: center; justify-content: center; font-weight: 800; color: white; font-size: 20px;">
                                    ${index + 1}
                                </div>
                                <div>
                                    <h4 style="font-weight: 800; margin-bottom: 8px; font-size: 18px; color: white;">${topicName}</h4>
                                    <div style="display: flex; align-items: center; gap: 10px;">
                                        <span style="color: #94a3b8; font-size: 12px;">
                                            <i class="fas fa-video" style="margin-right: 4px;"></i>
                                            Videos & Notes
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <i class="fas fa-chevron-right" style="color: #3b82f6; font-size: 18px;"></i>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // Open Content (original function with 3D updates)
        async function openContent(topicId, topicName) {
            appState.currentTopic = { id: topicId, name: topicName };
            
            document.getElementById('topicName').textContent = topicName;
            document.getElementById('pageTitle').textContent = 'Content';
            document.getElementById('pageSubtitle').textContent = topicName;
            
            switchTab('content');
            showContentTab('videos');
            
            try {
                showToast('Loading content...');
                
                const endpoint = `/get/livecourseclassbycoursesubtopconceptapiv3?courseid=${appState.currentBatch.id}&subjectid=${appState.currentSubject.id}&topicid=${topicId}&conceptid=&start=-1`;
                const encodedEndpoint = encodeURIComponent(endpoint);
                const url = `${API_BASE}?endpoint=${encodedEndpoint}`;
                
                if (appState.debugMode) {
                    console.log('Content API URL:', url);
                }
                
                const response = await fetch(url);
                const data = await response.json();
                
                if (appState.debugMode) {
                    console.log('Content API Response:', data);
                }
                
                if (data.data && data.data.length > 0) {
                    appState.content = data.data;
                    filterContent3D();
                    showToast('Content loaded');
                } else {
                    loadSampleContent();
                    showToast('Loaded sample content');
                }
            } catch (error) {
                console.error('Error loading content:', error);
                loadSampleContent();
                showToast('Loaded sample content');
            }
        }

        // Load Sample Content (unchanged)
        function loadSampleContent() {
            appState.content = [
                {
                    id: 'sample1',
                    Title: 'Introduction Video',
                    pdf_link: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
                },
                {
                    id: 'sample2',
                    Title: 'Basic Concepts Lecture',
                    pdf_link: null
                },
                {
                    id: 'sample3',
                    Title: 'Study Notes PDF',
                    pdf_link: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
                },
                {
                    id: 'sample4',
                    Title: 'Practice Questions Video',
                    pdf_link: null
                }
            ];
            
            filterContent3D();
        }

        // Show Content Tab
        function showContentTab(type) {
            appState.contentType = type;
            
            // Update tab buttons
            document.querySelectorAll('.tab-3d').forEach(tab => tab.classList.remove('active'));
            document.getElementById(`tab${type.charAt(0).toUpperCase() + type.slice(1)}`).classList.add('active');
            
            filterContent3D();
        }

        // Filter Content with 3D Cards
        function filterContent3D() {
            const container = document.getElementById('contentList');
            if (!container || !appState.content) return;

            let filtered = appState.content;
            
            if (appState.contentType === 'videos') {
                filtered = appState.content.filter(item => item.id);
            } else if (appState.contentType === 'notes') {
                filtered = appState.content.filter(item => item.pdf_link || item.pdf_link2);
            }

            if (filtered.length === 0) {
                container.innerHTML = `
                    <div class="card-3d card-large" style="text-align: center; padding: 50px 20px;">
                        <i class="fas fa-${appState.contentType === 'videos' ? 'video-slash' : 'file-slash'}" style="font-size: 48px; color: #64748b; margin-bottom: 20px;"></i>
                        <h4 style="font-size: 18px; font-weight: 700; margin-bottom: 10px; color: #94a3b8;">No ${appState.contentType} available</h4>
                        <p style="color: #64748b; font-size: 14px;">No ${appState.contentType} found for this topic.</p>
                    </div>
                `;
                return;
            }

            container.innerHTML = filtered.map((item, index) => {
                const itemId = item.id || 'unknown';
                const title = item.Title || 'Untitled Content';
                const isVideo = appState.contentType === 'videos';
                const isFavorite = appState.favorites.includes((isVideo ? 'video_' : 'pdf_') + itemId);
                const colors = isVideo ? ['#3b82f6', '#2563eb'] : ['#ef4444', '#dc2626'];
                
                return `
                    <div class="card-3d" style="border-left: 4px solid ${colors[0]};">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 20px;">
                            <div style="flex: 1;">
                                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                                    <div style="width: 50px; height: 50px; border-radius: 12px; background: ${colors[0]}; display: flex; align-items: center; justify-content: center;">
                                        <i class="fas ${isVideo ? 'fa-play' : 'fa-file-pdf'}" style="color: white; font-size: 20px;"></i>
                                    </div>
                                    <div style="flex: 1;">
                                        <h4 style="font-weight: 800; margin-bottom: 8px; font-size: 17px; color: white;">${title}</h4>
                                        <div style="display: flex; align-items: center; gap: 10px;">
                                            <span style="background: ${colors[1]}20; color: ${colors[0]}; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; border: 1px solid ${colors[1]}40;">
                                                ${isVideo ? 'VIDEO LECTURE' : 'PDF NOTES'}
                                            </span>
                                            <span style="color: #94a3b8; font-size: 12px;">
                                                <i class="fas fa-clock" style="margin-right: 4px;"></i>
                                                15 mins
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div style="display: flex; gap: 10px; margin-top: 15px;">
                                    <button onclick="${isVideo ? `playVideo('${itemId}')` : `openPDF('${item.pdf_link || item.pdf_link2}')`}" 
                                            class="btn-3d" style="flex: 1; background: ${colors[0]}; padding: 12px;">
                                        <i class="fas ${isVideo ? 'fa-play' : 'fa-eye'}" style="margin-right: 8px;"></i>
                                        ${isVideo ? 'Play Video' : 'View PDF'}
                                    </button>
                                    <button onclick="toggleFavorite('${isVideo ? 'video_' : 'pdf_'}${itemId}')" 
                                            style="width: 50px; background: ${isFavorite ? '#ef4444' : 'rgba(30, 41, 59, 0.6)'}; color: ${isFavorite ? 'white' : '#94a3b8'}; border: 1px solid ${isFavorite ? '#ef4444' : 'rgba(59, 130, 246, 0.3)'}; border-radius: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                                        <i class="${isFavorite ? 'fas' : 'far'} fa-heart"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // Switch Tab with 3D Animation
        function switchTab(tabName) {
            // Hide all pages
            document.querySelectorAll('.page').forEach(page => {
                page.classList.remove('active');
            });
            
            // Update navigation
            document.querySelectorAll('.nav-item-3d').forEach(item => {
                item.classList.remove('active');
            });
            
            // Show selected page
            const page = document.getElementById('page-' + tabName);
            if (page) {
                page.classList.add('active');
                
                // Update active nav item
                if (['home', 'favorites', 'profile'].includes(tabName)) {
                    document.querySelector(`.nav-item-3d[onclick="switchTab('${tabName}')"]`).classList.add('active');
                    
                    // Update header
                    const titles = {
                        home: '3D Learning Portal',
                        favorites: 'Saved Items',
                        profile: 'Your Profile'
                    };
                    const subtitles = {
                        home: 'Explore batches & subjects',
                        favorites: 'Your personalized collection',
                        profile: 'Manage your learning journey'
                    };
                    
                    document.getElementById('pageTitle').textContent = titles[tabName];
                    document.getElementById('pageSubtitle').textContent = subtitles[tabName];
                }
            }
        }

        // Show Toast with 3D Style
        function showToast(message) {
            const existingToast = document.querySelector('.toast-3d');
            if (existingToast) {
                existingToast.remove();
            }
            
            const toast = document.createElement('div');
            toast.className = 'toast-3d';
            toast.textContent = message;
            document.body.appendChild(toast);
            
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.style.opacity = '0';
                    toast.style.transform = 'translateX(-50%) translateY(-100px)';
                    setTimeout(() => toast.remove(), 300);
                }
            }, 3000);
        }

        // Search Batches (unchanged)
        function searchBatches() {
            const searchTerm = document.getElementById('searchInput').value.toLowerCase();
            
            if (!searchTerm) {
                renderBatches3D(appState.batches);
                return;
            }
            
            const filtered = appState.batches.filter(batch => 
                batch.course_name.toLowerCase().includes(searchTerm)
            );
            
            renderBatches3D(filtered);
        }

        // Go Back with Animation
        function goBack() {
            const currentPage = document.querySelector('.page.active').id;
            
            if (currentPage === 'page-subjects') {
                switchTab('home');
            } else if (currentPage === 'page-topics') {
                switchTab('subjects');
            } else if (currentPage === 'page-content') {
                switchTab('topics');
            }
        }

        // The following functions remain exactly the same as in the original code:
        // playVideo(), openPDF(), toggleFavorite(), decrypt(), resetApp()
        // ... [All remaining original JavaScript functions go here unchanged]
        // Including the security script section

        // For brevity, I'm showing the structure but you should copy the exact
        // functions from the original code starting from li